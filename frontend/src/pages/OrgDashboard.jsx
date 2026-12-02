import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import InteractiveMap from '../components/InteractiveMap.jsx';
import { Users, MapPin, AlertTriangle, Plus, ShieldCheck, TrendingUp } from 'lucide-react';

export default function OrgDashboard() {
  const { user, getActiveRole, getActiveOrgId, organizations } = useApp();
  const role = getActiveRole();
  const orgId = getActiveOrgId();

  const activeOrgName = organizations.find(o => o.id === orgId)?.name || 'My Organization';

  // State Management
  const [stats, setStats] = useState({ lost_count: 0, found_count: 0, potential_matches_count: 0, pending_claims_count: 0, returned_count: 0, recovery_rate: 0 });
  const [staff, setStaff] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [mapMarkers, setMapMarkers] = useState([]);

  // Form states for adding staff
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (orgId) {
      loadOrgData();
    }
  }, [orgId]);

  const loadOrgData = async () => {
    try {
      const dashboardStats = await api.getOrgStats(orgId);
      setStats(dashboardStats);

      const aggregatedHotspots = await api.getHotspots(orgId);
      setHotspots(aggregatedHotspots);

      // Get items for map markers
      const itemsList = await api.getItems({ organization_id: orgId });
      const markers = itemsList.map(item => ({
        id: item.id,
        latitude: item.latitude,
        longitude: item.longitude,
        title: `${item.name} (${item.type})`,
        type: item.type
      }));
      setMapMarkers(markers);

      if (role === 'org_admin') {
        const staffList = await api.getStaff(orgId);
        setStaff(staffList);
      }
    } catch (err) {
      console.error('Error loading organization details:', err);
    }
  };

  const handleAddStaffSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.createStaff({
        name: staffName,
        email: staffEmail,
        phone: staffPhone,
        password: staffPassword,
        organization_id: orgId
      });
      alert('Staff member registered successfully!');
      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
      setStaffPassword('');
      setShowAddStaff(false);
      loadOrgData();
    } catch (err) {
      alert(err.message || 'Error registering staff.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ marginBottom: '0.25rem' }}>{activeOrgName} Console</h1>
        <p style={{ color: 'var(--text-medium)', fontSize: '0.95rem' }}>
          Manage local cases, inspect staff activity logs, and analyze lost hotspots.
        </p>
      </div>

      {/* Stats Summary cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1.5rem'
      }}>
        <div className="card">
          <div style={{ fontSize: '2rem', fontWeight: 800 }}>{stats.lost_count}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', fontWeight: 600 }}>Total Lost Reports</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '2rem', fontWeight: 800 }}>{stats.found_count}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', fontWeight: 600 }}>Total Found Reports</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-color)' }}>{stats.potential_matches_count}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', fontWeight: 600 }}>Potential Matches</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success-color)' }}>{stats.recovery_rate}%</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', fontWeight: 600 }}>Recovery Success Rate</div>
        </div>
      </div>

      {/* Main Grid: Map & Hotspots */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '2rem',
        flexWrap: 'wrap'
      }}>
        
        {/* Left Column: Interactive Map */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={18} color="var(--primary-color)" />
            <span>Interactive Loss & Recovery Map</span>
          </h3>
          {mapMarkers.length === 0 ? (
            <div style={{ height: '350px', backgroundColor: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light)', borderRadius: '12px' }}>
              No active coordinates registered yet.
            </div>
          ) : (
            <InteractiveMap markers={mapMarkers} />
          )}
        </div>

        {/* Right Column: Hotspots Aggregator (Frame I.32) */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} color="var(--warning-color)" />
            <span>Lost Hotspots</span>
          </h3>
          
          {hotspots.length === 0 ? (
            <div style={{ color: 'var(--text-light)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              Insufficient report history to aggregate hotspots.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {hotspots.map((spot, idx) => (
                <div 
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'var(--bg-app)',
                    borderRadius: '6px',
                    fontSize: '0.85rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      display: 'inline-block',
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: spot.severity === 'high' ? 'var(--danger-color)' : spot.severity === 'medium' ? 'var(--warning-color)' : 'var(--success-color)'
                    }} />
                    <span style={{ fontWeight: 600 }}>{spot.location}</span>
                  </div>
                  
                  <span className="badge badge-info">{spot.count} cases</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* ================= STAFF MANAGEMENT SECTION (Frame C.10) ================= */}
      {role === 'org_admin' && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={20} color="var(--primary-color)" />
              <span>Lost & Found Staff Management</span>
            </h3>
            
            <button onClick={() => setShowAddStaff(!showAddStaff)} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
              <Plus size={14} /> Add Authorized Staff
            </button>
          </div>

          {/* Add Staff form block */}
          {showAddStaff && (
            <form onSubmit={handleAddStaffSubmit} style={{
              backgroundColor: 'var(--bg-app)',
              padding: '1.5rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              marginBottom: '1.5rem'
            }}>
              <h4 style={{ marginBottom: '1rem' }}>Register Staff Account</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input type="text" className="form-input" value={staffName} onChange={(e) => setStaffName(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input type="email" className="form-input" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input type="tel" className="form-input" value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input type="password" className="form-input" value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} required />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Adding...' : 'Create Account'}
                </button>
                <button type="button" onClick={() => setShowAddStaff(false)} className="btn btn-outline">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Staff members list table */}
          {staff.length === 0 ? (
            <div style={{ color: 'var(--text-light)', fontSize: '0.85rem', padding: '1rem 0' }}>
              No staff members registered for this organization yet.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-medium)' }}>
                  <th style={{ padding: '0.5rem' }}>Name</th>
                  <th style={{ padding: '0.5rem' }}>Email</th>
                  <th style={{ padding: '0.5rem' }}>Phone</th>
                  <th style={{ padding: '0.5rem' }}>Registered At</th>
                </tr>
              </thead>
              <tbody>
                {staff.map(member => (
                  <tr key={member.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{member.name}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{member.email}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{member.phone}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-light)' }}>
                      {new Date(member.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

    </div>
  );
}
