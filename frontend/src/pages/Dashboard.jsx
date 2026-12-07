import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import { Plus, ArrowRight } from 'lucide-react';
import backpackBlue from '../assets/backpack_blue.jpg';
import backpackBlack from '../assets/backpack_black.jpg';
import verifiedShield from '../assets/verified_shield.jpg';

export default function Dashboard() {
  const { user, setPage, notifications, markNotifRead } = useApp();

  // Stats States
  const [userStats, setUserStats] = useState({ lost: 0, found: 0, matches: 0, claims: 0 });
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const myItems = await api.getMyItems();
      const lost = myItems.filter(i => i.type === 'lost').length;
      const found = myItems.filter(i => i.type === 'found').length;
      
      const matches = await api.getMatches();
      const claims = await api.getClaims();

      setUserStats({
        lost,
        found,
        matches: matches.length,
        claims: claims.length
      });

      setRecentItems(myItems.slice(0, 5));
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReport = (type) => {
    setPage('report', { itemType: type });
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem', fontSize: '1.2rem', color: 'var(--text-medium)' }}>Loading Dashboard...</div>;
  }

  return (
    <div>
      {/* Welcome Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '2rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>Welcome back, {user?.name.split(' ')[0]} 👋</h1>
          <p style={{ color: 'var(--text-medium)', fontSize: '0.95rem' }}>
            Here&apos;s what&apos;s happening with your lost &amp; found reports.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => handleCreateReport('lost')} className="btn btn-primary" style={{ borderRadius: '8px' }}>
            <Plus size={16} /> Report Lost
          </button>
          <button onClick={() => handleCreateReport('found')} className="btn btn-outline" style={{ borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <Plus size={16} /> Report Found
          </button>
        </div>
      </div>

      {/* ================= USER METRICS PANEL ================= */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        <div className="card" onClick={() => setPage('search')} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '2.25rem', fontWeight: 800 }}>{userStats.lost}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-medium)' }}>My Lost Reports</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            <img src={backpackBlue} alt="Lost" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </div>
        
        <div className="card" onClick={() => setPage('search')} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '2.25rem', fontWeight: 800 }}>{userStats.found}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-medium)' }}>My Found Reports</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            <img src={backpackBlack} alt="Found" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </div>

        <div className="card" onClick={() => setPage('matches')} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>{userStats.matches}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-medium)' }}>Potential Matches</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            <img src={backpackBlue} alt="Matches" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </div>

        <div className="card" onClick={() => setPage('claims')} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '2.25rem', fontWeight: 800 }}>{userStats.claims}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-medium)' }}>Claims &amp; Approvals</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            <img src={verifiedShield} alt="Claims" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </div>
      </div>

      {/* Main Grid: Activity & Notifications */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '2rem',
        flexWrap: 'wrap'
      }}>
        
        {/* Left pane: Recent Activity / Items List */}
        <div>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0 }}>Recent Activity</h3>
              <button onClick={() => setPage('search')} style={{ fontSize: '0.85rem', color: 'var(--primary-color)', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                View all <ArrowRight size={14} />
              </button>
            </div>

            {recentItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-light)', fontSize: '0.9rem' }}>
                No recent activity to display.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recentItems.map(item => (
                  <div 
                    key={item.id} 
                    onClick={() => setPage('search', { keyword: item.name })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      backgroundColor: 'var(--bg-app)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'var(--transition-fast)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                        <img src={item.type === 'lost' ? backpackBlue : backpackBlack} alt="Item" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>{item.location_name}</span>
                          <span>•</span>
                          <span>{item.lost_found_date}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <span className={`badge ${
                        item.status === 'returned' ? 'badge-success' : 
                        item.status === 'matching' ? 'badge-primary' : 'badge-warning'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right pane: Notifications feed sidebar */}
        <div>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0 }}>Notifications</h3>
              <span className="badge badge-info">{notifications.filter(n => n.is_read === 0).length} Unread</span>
            </div>

            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-light)', fontSize: '0.9rem' }}>
                You have no notifications yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {notifications.slice(0, 5).map(notif => (
                  <div 
                    key={notif.id}
                    onClick={() => {
                      markNotifRead(notif.id);
                      if (notif.type === 'match') setPage('matches');
                      else if (notif.type === 'chat' || notif.type === 'contact') setPage('chat');
                      else if (notif.type === 'claim') setPage('claims');
                    }}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '8px',
                      backgroundColor: notif.is_read === 0 ? '#f0f6ff' : 'var(--bg-app)',
                      borderLeft: notif.is_read === 0 ? '4px solid var(--primary-color)' : '4px solid transparent',
                      cursor: 'pointer',
                      transition: 'var(--transition-fast)'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{notif.title}</span>
                      <span style={{ fontSize: '0.65rem', fontWeight: 500, color: 'var(--text-light)' }}>
                        {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-medium)', marginTop: '0.15rem' }}>
                      {notif.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
