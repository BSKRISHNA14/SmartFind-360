import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import { Building2, Plus, ShieldCheck, Mail, MapPin, BadgePercent, AlertTriangle, AlertCircle } from 'lucide-react';

export default function SuperAdminDashboard() {
  const { organizations, loadOrgs } = useApp();
  const [orgsList, setOrgsList] = useState([]);
  
  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState('college');
  const [address, setAddress] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Security Flags Mock Data (Frame G.25 Suspicious Claim Detection)
  const [securityFlags] = useState([
    { id: 1, user: 'Unknown Finder', type: 'Repetitive Claim Failure', severity: 'high', date: '2026-08-15', remarks: 'User failed ownership questions 5 consecutive times on "iPhone 13" claim.' },
    { id: 2, user: 'Suman Banerjee', type: 'Multiple Claim Spike', severity: 'medium', date: '2026-08-14', remarks: 'User submitted 8 claims for different brands of backpacks within 1 hour.' }
  ]);

  useEffect(() => {
    fetchOrgs();
  }, []);

  const fetchOrgs = async () => {
    try {
      const list = await api.getOrgs();
      setOrgsList(list);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddOrg = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.createOrg({ name, type, address });
      alert('Organization registered successfully in SmartFind 360 network!');
      setName('');
      setAddress('');
      setShowAddForm(false);
      fetchOrgs();
    } catch (err) {
      alert(err.message || 'Error registering organization.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1>SmartFind 360 Network Administration</h1>
        <p style={{ color: 'var(--text-medium)', fontSize: '0.95rem' }}>
          Global oversight panel: manage partner network nodes and audit platform security alerts.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '2rem',
        flexWrap: 'wrap'
      }}>
        
        {/* Left Column: Organizations list */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building2 size={20} color="var(--primary-color)" />
              <span>Registered Network Nodes</span>
            </h3>
            
            <button onClick={() => setShowAddForm(!showAddForm)} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
              <Plus size={14} /> Register Node
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleAddOrg} style={{
              backgroundColor: 'var(--bg-app)',
              padding: '1.5rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              marginBottom: '1.5rem'
            }}>
              <h4 style={{ marginBottom: '1rem' }}>Register New Node</h4>
              <div className="form-group">
                <label className="form-label">Node Name</label>
                <input type="text" className="form-input" placeholder="e.g. Bangalore Central Station" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Node Type</label>
                  <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="college">College Campus</option>
                    <option value="hotel">Hotel / Hospitality</option>
                    <option value="railway">Railway Station</option>
                    <option value="airport">Airport Terminal</option>
                    <option value="mall">Shopping Mall</option>
                    <option value="hospital">Hospital Complex</option>
                    <option value="other">Other Commercial Node</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input type="text" className="form-input" placeholder="e.g. Sector 5, Outer Ring Rd" value={address} onChange={(e) => setAddress(e.target.value)} required />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Registering...' : 'Register Node'}
                </button>
                <button type="button" onClick={() => setShowAddForm(false)} className="btn btn-outline">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {orgsList.length === 0 ? (
            <div style={{ color: 'var(--text-light)', padding: '2rem 0', textAlign: 'center' }}>
              No registered organizations found.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-medium)' }}>
                  <th style={{ padding: '0.5rem' }}>Node ID</th>
                  <th style={{ padding: '0.5rem' }}>Name</th>
                  <th style={{ padding: '0.5rem' }}>Type</th>
                  <th style={{ padding: '0.5rem' }}>Address</th>
                </tr>
              </thead>
              <tbody>
                {orgsList.map(org => (
                  <tr key={org.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 700, color: 'var(--text-light)' }}>#{org.id}</td>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{org.name}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>{org.type}</span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-medium)' }}>{org.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right Column: Platform security audit logs */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={18} color="var(--danger-color)" />
            <span>Fraud Audit Center</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {securityFlags.map(flag => (
              <div 
                key={flag.id}
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-app)',
                  borderLeft: flag.severity === 'high' ? '4px solid var(--danger-color)' : '4px solid var(--warning-color)',
                  fontSize: '0.8rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '0.25rem' }}>
                  <span>{flag.type}</span>
                  <span className={`badge ${flag.severity === 'high' ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '0.55rem' }}>
                    {flag.severity}
                  </span>
                </div>
                <div style={{ color: 'var(--text-medium)', fontStyle: 'italic', marginBottom: '0.25rem' }}>
                  "{flag.remarks}"
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
                  <span>Account: {flag.user}</span>
                  <span>{flag.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
