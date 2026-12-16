import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import ItemDetailsModal from '../components/ItemDetailsModal.jsx';
import { Plus, ArrowRight } from 'lucide-react';
import backpackBlue from '../assets/backpack_blue.jpg';
import backpackBlack from '../assets/backpack_black.jpg';
import verifiedShield from '../assets/verified_shield.jpg';

export default function Dashboard() {
  const { user, setPage } = useApp();

  // Stats & Feed States
  const [userStats, setUserStats] = useState({ lost: 0, found: 0, matches: 0, claims: 0 });
  const [allItems, setAllItems] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [feedTab, setFeedTab] = useState('found'); // 'found' | 'lost' | 'mine'
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [allList, myList, matches, claims] = await Promise.all([
        api.getItems(),
        api.getMyItems(),
        api.getMatches(),
        api.getClaims()
      ]);

      const lost = myList.filter(i => i.type === 'lost').length;
      const found = myList.filter(i => i.type === 'found').length;

      setUserStats({
        lost,
        found,
        matches: matches.length,
        claims: claims.length
      });

      setAllItems(allList);
      setMyItems(myList);
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const foundFeedItems = allItems.filter(i => i.type === 'found');
  const lostFeedItems = allItems.filter(i => i.type === 'lost');
  const displayedItems = feedTab === 'found' ? foundFeedItems : feedTab === 'lost' ? lostFeedItems : myItems;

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

      {/* Full-Width Lost & Found Feed with Tabs */}
      <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Lost &amp; Found Feed</h3>
              <button onClick={() => setPage('search')} style={{ fontSize: '0.85rem', color: 'var(--primary-color)', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                Search all <ArrowRight size={14} />
              </button>
            </div>

            {/* Feed Tabs */}
            <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '2px solid var(--border-color)', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setFeedTab('found')}
                style={{
                  padding: '0.55rem 0.75rem',
                  border: 'none',
                  background: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  color: feedTab === 'found' ? 'var(--primary-color)' : 'var(--text-medium)',
                  borderBottom: feedTab === 'found' ? '2px solid var(--primary-color)' : '2px solid transparent',
                  marginBottom: '-2px'
                }}
              >
                Found Items ({foundFeedItems.length})
              </button>
              <button
                onClick={() => setFeedTab('lost')}
                style={{
                  padding: '0.55rem 0.75rem',
                  border: 'none',
                  background: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  color: feedTab === 'lost' ? 'var(--primary-color)' : 'var(--text-medium)',
                  borderBottom: feedTab === 'lost' ? '2px solid var(--primary-color)' : '2px solid transparent',
                  marginBottom: '-2px'
                }}
              >
                Lost Items ({lostFeedItems.length})
              </button>
              <button
                onClick={() => setFeedTab('mine')}
                style={{
                  padding: '0.55rem 0.75rem',
                  border: 'none',
                  background: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  color: feedTab === 'mine' ? 'var(--primary-color)' : 'var(--text-medium)',
                  borderBottom: feedTab === 'mine' ? '2px solid var(--primary-color)' : '2px solid transparent',
                  marginBottom: '-2px'
                }}
              >
                My Reports ({myItems.length})
              </button>
            </div>

            {displayedItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-light)', fontSize: '0.9rem' }}>
                {feedTab === 'found'
                  ? 'No found items reported yet.'
                  : feedTab === 'lost'
                    ? 'No lost items reported yet.'
                    : 'You have not filed any lost or found reports yet.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {displayedItems.map(item => {
                  const isMine = item.reporter_id === user?.id;
                  const firstImg = item.image_path ? item.image_path.split(',')[0].trim() : null;
                  const thumbSrc = firstImg
                    ? `http://localhost:5000/${firstImg}`
                    : (item.type === 'lost' ? backpackBlue : backpackBlack);
                  return (
                    <div 
                      key={item.id} 
                      onClick={() => setSelectedItem(item)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.85rem 1rem',
                        backgroundColor: 'var(--bg-app)',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        transition: 'var(--transition-fast)',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', minWidth: '200px', flex: 1 }}>
                        <div style={{ width: '44px', height: '44px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0 }}>
                          <img src={thumbSrc} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span>{item.name}</span>
                            <span className={`badge ${item.type === 'lost' ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: '0.65rem' }}>
                              {item.type}
                            </span>
                            <span className={`badge ${
                              item.status === 'returned' ? 'badge-success' : 
                              item.status === 'matching' ? 'badge-primary' : 'badge-warning'
                            }`} style={{ fontSize: '0.65rem' }}>
                              {item.status}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                            <span>📍 {item.location_name}</span>
                            <span>•</span>
                            <span>{item.lost_found_date}</span>
                            {!isMine && item.reporter_name && (
                              <>
                                <span>•</span>
                                <span>👤 {item.reporter_name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedItem(item);
                        }}
                        className="btn btn-outline"
                        style={{ fontSize: '0.75rem', padding: '0.4rem 0.85rem', backgroundColor: 'white' }}
                      >
                        View Details →
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
      </div>

      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          currentUserId={user?.id}
          onClose={() => setSelectedItem(null)}
          setPage={setPage}
          onRefresh={loadDashboardData}
        />
      )}
    </div>
  );
}
