import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import { Search as SearchIcon, Filter, Clock, Eye, AlertCircle } from 'lucide-react';

export default function Search() {
  const { organizations, setPage } = useApp();

  // Filter States
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState(''); // 'lost' | 'found' | ''
  const [category, setCategory] = useState('');
  const [orgId, setOrgId] = useState('');
  const [status, setStatus] = useState('');
  
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Status History states
  const [selectedItemHistory, setSelectedItemHistory] = useState(null);
  const [historyLogs, setHistoryLogs] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    loadItems();
  }, [type, category, orgId, status]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const params = {};
      if (type) params.type = type;
      if (category) params.category = category;
      if (orgId) params.organization_id = orgId;
      if (status) params.status = status;
      if (keyword) params.keyword = keyword;

      const data = await api.getItems(params);
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadItems();
  };

  const handleOpenHistory = async (item) => {
    setSelectedItemHistory(item);
    setHistoryLoading(true);
    try {
      const logs = await api.getItemHistory(item.id);
      setHistoryLogs(logs);
    } catch (err) {
      console.error('Error fetching item history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Search Header */}
      <div>
        <h1>Search & Filter Database</h1>
        <p style={{ color: 'var(--text-medium)', fontSize: '0.95rem' }}>
          Manually inspect active lost & found records filed across the partner organization network.
        </p>
      </div>

      {/* Filter Options Controls Card */}
      <div className="card" style={{ padding: '1.5rem' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Keyword Search Input */}
          <div style={{ display: 'flex', gap: '0.75rem', position: 'relative' }}>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Search by keywords, brand names, colors, location features..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ paddingLeft: '2.5rem', fontSize: '0.95rem' }}
            />
            <SearchIcon size={18} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <button type="submit" className="btn btn-primary">Search</button>
          </div>

          {/* Filters Selectors Row */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
            alignItems: 'center',
            marginTop: '0.5rem'
          }}>
            <div>
              <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Item Type</label>
              <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">All Types (Lost & Found)</option>
                <option value="lost">🎒 Lost Items</option>
                <option value="found">📦 Found Items</option>
              </select>
            </div>

            <div>
              <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Category</label>
              <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All Categories</option>
                <option value="Bags">Bags / Backpacks</option>
                <option value="Electronics">Electronics</option>
                <option value="Documents">Documents / ID Cards</option>
                <option value="Wallets">Wallets & Purses</option>
                <option value="Keys">Keys</option>
                <option value="Clothing">Clothing</option>
              </select>
            </div>

            <div>
              <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Organization Node</label>
              <select className="form-select" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                <option value="">All Organizations</option>
                {organizations.map(org => (
                  <option key={org.id} value={org.id}>{org.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Case Status</label>
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="matching">Matching</option>
                <option value="claim_submitted">Claim Filed</option>
                <option value="verified">Verified</option>
                <option value="returned">Returned</option>
              </select>
            </div>
          </div>

        </form>
      </div>

      {/* Results Display */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-medium)' }}>Searching items...</div>
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-light)' }}>
          No items found matching the selected filters.
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem'
        }}>
          {items.map(item => (
            <div key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                  <span className={`badge ${item.type === 'lost' ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: '0.65rem' }}>
                    {item.type}
                  </span>
                  <span className="badge badge-info" style={{ fontSize: '0.65rem' }}>{item.status}</span>
                </div>

                {item.image_path && (
                  <img 
                    src={`http://localhost:5000/${item.image_path}`} 
                    alt={item.name} 
                    style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.5rem', border: '1px solid var(--border-color)' }}
                  />
                )}

                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>{item.name}</h3>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <span>📍 {item.location_name}</span>
                  <span>•</span>
                  <span>🏢 {item.organization_name}</span>
                </div>

                <p style={{ fontSize: '0.8rem', color: 'var(--text-medium)', marginTop: '0.5rem', fontStyle: 'italic' }}>
                  "{item.description}"
                </p>

                {item.identifying_features && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', marginTop: '0.25rem' }}>
                    <strong>Features:</strong> {item.identifying_features}
                  </div>
                )}
              </div>

              {/* Action row (View History button) */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>
                  Filed: {item.lost_found_date}
                </span>

                <button 
                  onClick={() => handleOpenHistory(item)}
                  className="btn btn-outline" 
                  style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
                >
                  <Clock size={12} /> Audit Log
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= STATUS CHANGE HISTORY AUDIT POPUP (Frame 7/I.32) ================= */}
      {selectedItemHistory && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>Item Audit Trail Log</h3>
              <button 
                onClick={() => setSelectedItemHistory(null)}
                style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--text-medium)' }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{selectedItemHistory.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '0.15rem' }}>Item ID: #{selectedItemHistory.id}</div>
            </div>

            {historyLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center' }}>Loading log history...</div>
            ) : historyLogs.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-light)' }}>No status history logged yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'relative', paddingLeft: '1.5rem' }}>
                {/* Timeline vertical connector line */}
                <div style={{ position: 'absolute', top: '10px', bottom: '10px', left: '6px', width: '2px', backgroundColor: 'var(--border-color)' }} />
                
                {historyLogs.map(log => (
                  <div key={log.id} style={{ position: 'relative' }}>
                    {/* Timeline bullet */}
                    <div style={{
                      position: 'absolute',
                      top: '4px',
                      left: '-23px',
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-color)',
                      border: '2px solid white',
                      boxShadow: '0 0 0 3px var(--primary-light)'
                    }} />

                    <div style={{ fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span style={{ textTransform: 'capitalize' }}>Status: {log.new_status}</span>
                        <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-light)' }}>
                          {new Date(log.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', margin: '0.15rem 0' }}>
                        {log.remarks}
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-light)' }}>
                        Updated by: {log.changed_by_name} ({log.changed_by_role})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
