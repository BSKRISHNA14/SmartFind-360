import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import ItemDetailsModal from '../components/ItemDetailsModal.jsx';
import {
  Plus,
  ArrowRight,
  Search as SearchIcon,
  MapPin,
  Calendar,
  Backpack,
  Package,
  GitCompareArrows,
  BadgeCheck,
  Smartphone,
  Wallet,
  KeyRound,
  FileText
} from 'lucide-react';
import backpackBlue from '../assets/backpack_blue.jpg';
import backpackBlack from '../assets/backpack_black.jpg';

function CategoryPlaceholder({ category }) {
  const cat = (category || '').toLowerCase();
  let Icon = Package;
  if (cat.includes('electronic') || cat.includes('phone')) Icon = Smartphone;
  else if (cat.includes('wallet')) Icon = Wallet;
  else if (cat.includes('key')) Icon = KeyRound;
  else if (cat.includes('doc') || cat.includes('card')) Icon = FileText;
  else if (cat.includes('bag')) Icon = Backpack;

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.4rem',
      background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
      color: '#2563eb'
    }}>
      <Icon size={48} strokeWidth={1.6} />
      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {category || 'Item'}
      </span>
    </div>
  );
}

export default function Dashboard() {
  const { user, setPage } = useApp();

  // Stats & Feed States
  const [userStats, setUserStats] = useState({ lost: 0, found: 0, matches: 0, claims: 0 });
  const [allItems, setAllItems] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [feedTab, setFeedTab] = useState('all'); // 'all' | 'found' | 'lost' | 'mine'
  const [feedSearch, setFeedSearch] = useState('');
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
  const tabItems =
    feedTab === 'all' ? allItems
    : feedTab === 'found' ? foundFeedItems
    : feedTab === 'lost' ? lostFeedItems
    : myItems;

  const query = feedSearch.trim().toLowerCase();
  const displayedItems = query
    ? tabItems.filter(item =>
        item.name?.toLowerCase().includes(query) ||
        item.location_name?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query)
      )
    : tabItems;

  const statCards = [
    { label: 'My Lost Reports', value: userStats.lost, Icon: Backpack, page: 'search' },
    { label: 'My Found Reports', value: userStats.found, Icon: Package, page: 'search' },
    { label: 'Potential Matches', value: userStats.matches, Icon: GitCompareArrows, page: 'matches' },
    { label: 'Claims & Approvals', value: userStats.claims, Icon: BadgeCheck, page: 'claims' }
  ];

  const feedTabs = [
    { id: 'all', label: `All Items (${allItems.length})` },
    { id: 'found', label: `Found Items (${foundFeedItems.length})` },
    { id: 'lost', label: `Lost Items (${lostFeedItems.length})` },
    { id: 'mine', label: `My Reports (${myItems.length})` }
  ];

  const handleCreateReport = (type) => {
    setPage('report', { itemType: type });
  };

  const getStatusBadgeStyle = (status) => {
    if (status === 'returned') return { backgroundColor: '#16a34a', color: '#ffffff' };
    if (status === 'matching') return { backgroundColor: '#2563eb', color: '#ffffff' };
    if (status === 'verified' || status === 'claim_submitted') return { backgroundColor: '#d97706', color: '#ffffff' };
    return { backgroundColor: '#475569', color: '#ffffff' };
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
        marginBottom: '1.25rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1 style={{ marginBottom: '0.2rem', fontSize: '1.65rem' }}>Welcome back, {user?.name.split(' ')[0]} 👋</h1>
          <p style={{ color: 'var(--text-medium)', fontSize: '0.9rem' }}>
            Browse reported items below or file a new lost/found report.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => handleCreateReport('lost')} className="btn btn-primary" style={{ borderRadius: '8px' }}>
            <Plus size={16} /> Report Lost
          </button>
          <button onClick={() => handleCreateReport('found')} className="btn btn-outline" style={{ borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: 'var(--text-dark)' }}>
            <Plus size={16} /> Report Found
          </button>
        </div>
      </div>

      {/* ================= COMPACT ICON METRICS STRIP ================= */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '1.25rem'
      }}>
        {statCards.map(({ label, value, Icon, page }) => (
          <div
            key={label}
            className="card"
            onClick={() => setPage(page)}
            style={{
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.25rem',
              marginBottom: 0,
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff'
            }}
          >
            <div>
              <div style={{ fontSize: '1.55rem', fontWeight: 800, lineHeight: 1.15, color: 'var(--text-dark)' }}>
                {value}
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-medium)', marginTop: '0.25rem' }}>
                {label}
              </div>
            </div>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Icon size={20} strokeWidth={1.9} />
            </div>
          </div>
        ))}
      </div>

      {/* ================= MAIN LOST & FOUND FEED ================= */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: 0, border: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}>
        {/* Feed Header + Inline Search */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '0.85rem'
        }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Lost &amp; Found Feed</h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-end' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
              <SearchIcon size={15} color="#94a3b8" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Filter by item or location..."
                value={feedSearch}
                onChange={(e) => setFeedSearch(e.target.value)}
                style={{ paddingLeft: '2.2rem', paddingTop: '0.45rem', paddingBottom: '0.45rem', fontSize: '0.82rem', borderColor: '#e2e8f0' }}
              />
            </div>

            <button
              onClick={() => setPage('search')}
              className="btn btn-outline"
              style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem', borderColor: '#e2e8f0', backgroundColor: '#ffffff', color: 'var(--text-dark)', whiteSpace: 'nowrap' }}
            >
              Advanced Search <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Feed Tabs */}
        <div style={{ display: 'flex', gap: '1.25rem', borderBottom: '1px solid #e2e8f0', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          {feedTabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setFeedTab(tab.id)}
              style={{
                padding: '0.6rem 0.15rem',
                border: 'none',
                background: 'none',
                fontWeight: feedTab === tab.id ? 700 : 500,
                fontSize: '0.85rem',
                cursor: 'pointer',
                color: feedTab === tab.id ? '#2563eb' : 'var(--text-medium)',
                borderBottom: feedTab === tab.id ? '2px solid #2563eb' : '2px solid transparent',
                marginBottom: '-1px'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 3-Column Feed Grid */}
        {displayedItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-light)', fontSize: '0.95rem' }}>
            {query
              ? 'No items matched your filter.'
              : feedTab === 'found'
                ? 'No found items reported yet.'
                : feedTab === 'lost'
                  ? 'No lost items reported yet.'
                  : feedTab === 'mine'
                    ? 'You have not filed any lost or found reports yet.'
                    : 'No lost or found items reported yet.'}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
            gap: '1.25rem'
          }}>
            {displayedItems.map(item => {
              const isMine = item.reporter_id === user?.id;
              const firstImg = item.image_path ? item.image_path.split(',')[0].trim() : null;
              const isBag = (item.category || '').toLowerCase().includes('bag');
              const fallbackImg = isBag ? (item.type === 'lost' ? backpackBlue : backpackBlack) : null;
              const imgUrl = firstImg ? `http://localhost:5000/${firstImg}` : fallbackImg;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: 'var(--shadow-sm)',
                    transition: 'var(--transition-fast)'
                  }}
                >
                  {/* Card Image Stage + Overlaid Pill Badges */}
                  <div style={{ position: 'relative', width: '100%', height: '165px', backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={item.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: firstImg ? 'cover' : 'cover'
                        }}
                      />
                    ) : (
                      <CategoryPlaceholder category={item.category} />
                    )}

                    {/* Top-left Type + Status pills */}
                    <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span
                        className="badge"
                        style={{
                          fontSize: '0.65rem',
                          padding: '0.2rem 0.55rem',
                          backgroundColor: item.type === 'lost' ? '#ef4444' : '#10b981',
                          color: '#ffffff'
                        }}
                      >
                        {item.type}
                      </span>
                      <span
                        className="badge"
                        style={{
                          fontSize: '0.65rem',
                          padding: '0.2rem 0.55rem',
                          ...getStatusBadgeStyle(item.status)
                        }}
                      >
                        {item.status}
                      </span>
                    </div>

                    {/* Top-right YOURS badge */}
                    {isMine && (
                      <span
                        className="badge"
                        style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          fontSize: '0.65rem',
                          padding: '0.2rem 0.55rem',
                          backgroundColor: '#ffffff',
                          color: '#334155',
                          border: '1px solid #cbd5e1'
                        }}
                      >
                        YOURS
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: '1rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', flexGrow: 1 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                      {item.name}
                    </h3>

                    <p style={{
                      margin: 0,
                      fontSize: '0.8rem',
                      color: 'var(--text-medium)',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      lineHeight: 1.45
                    }}>
                      {item.description || 'No description provided.'}
                    </p>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.35rem',
                      fontSize: '0.73rem',
                      color: '#64748b',
                      marginTop: '0.25rem'
                    }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <MapPin size={12} /> {item.location_name}
                      </span>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Calendar size={12} /> {item.lost_found_date}
                      </span>
                      {!isMine && item.reporter_name && (
                        <>
                          <span>•</span>
                          <span>By {item.reporter_name}</span>
                        </>
                      )}
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        View Details <ArrowRight size={13} />
                      </span>
                    </div>
                  </div>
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
