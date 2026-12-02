import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { ShieldCheck, User, Users, Lock, Mail, Phone, Info } from 'lucide-react';
import loginLock from '../assets/login_lock.jpg';

export default function LoginPage() {
  const { login, register, organizations } = useApp();
  const [activeTab, setActiveTab] = useState('user'); // 'user' | 'org' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  
  // Login form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('user'); // 'user' | 'org_admin'
  const [regOrg, setRegOrg] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await register({
        name: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
        role: regRole,
        organization_id: regRole === 'org_admin' ? regOrg : null
      });
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please check details.');
    } finally {
      setLoading(false);
    }
  };

  // Helper helper to login immediately using seeded data
  const handleQuickLogin = async (mockEmail, mockPass) => {
    setLoading(true);
    setErrorMsg('');
    try {
      await login(mockEmail, mockPass);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      maxWidth: '850px',
      margin: '4rem auto',
      padding: '0 1rem',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
      gap: '2rem',
      alignItems: 'center'
    }}>
      {/* Left Column: 3D Lock pedestal visual */}
      <div className="card" style={{ 
        padding: 0, 
        overflow: 'hidden', 
        height: '480px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        margin: 0
      }}>
        <img 
          src={loginLock} 
          alt="Secure Login" 
          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
        />
      </div>

      <div className="card" style={{ padding: '2.5rem 2rem', margin: 0 }}>
        
        {/* Tab switchers */}
        <div style={{
          display: 'flex',
          borderBottom: '2px solid var(--border-color)',
          marginBottom: '2rem',
          gap: '1rem'
        }}>
          <button 
            onClick={() => { setActiveTab('user'); setErrorMsg(''); }}
            style={{
              padding: '0.75rem 0.5rem',
              border: 'none',
              background: 'none',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              color: activeTab === 'user' ? 'var(--primary-color)' : 'var(--text-medium)',
              borderBottom: activeTab === 'user' ? '2px solid var(--primary-color)' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            User Login
          </button>
          <button 
            onClick={() => { setActiveTab('org'); setErrorMsg(''); }}
            style={{
              padding: '0.75rem 0.5rem',
              border: 'none',
              background: 'none',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              color: activeTab === 'org' ? 'var(--primary-color)' : 'var(--text-medium)',
              borderBottom: activeTab === 'org' ? '2px solid var(--primary-color)' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            Organization Login
          </button>
          <button 
            onClick={() => { setActiveTab('register'); setErrorMsg(''); }}
            style={{
              padding: '0.75rem 0.5rem',
              border: 'none',
              background: 'none',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              color: activeTab === 'register' ? 'var(--primary-color)' : 'var(--text-medium)',
              borderBottom: activeTab === 'register' ? '2px solid var(--primary-color)' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div style={{
            backgroundColor: 'var(--danger-light)',
            color: 'var(--danger-color)',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '1.5rem'
          }}>
            {errorMsg}
          </div>
        )}

        {/* User / Org Login forms */}
        {(activeTab === 'user' || activeTab === 'org') && (
          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder={activeTab === 'user' ? 'name@example.com' : 'admin@organization.edu'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{ paddingLeft: '2.5rem' }}
                />
                <Mail size={16} color="var(--text-light)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Password</label>
                <a href="#forgot" style={{ fontSize: '0.8rem', color: 'var(--primary-color)', textDecoration: 'none', fontWeight: 600 }}>Forgot Password?</a>
              </div>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  className="form-input" 
                  placeholder="••••••••" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ paddingLeft: '2.5rem' }}
                />
                <Lock size={16} color="var(--text-light)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  id="show-password" 
                  checked={showPassword} 
                  onChange={(e) => setShowPassword(e.target.checked)} 
                  style={{ cursor: 'pointer' }}
                />
                <label htmlFor="show-password" style={{ fontSize: '0.75rem', color: 'var(--text-medium)', cursor: 'pointer', userSelect: 'none' }}>
                  Show Password
                </label>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem' }} disabled={loading}>
              {loading ? 'Logging in...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* Register Form */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Krishna Kumar"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                type="email" 
                className="form-input" 
                placeholder="krishna@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="+919000100021"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="••••••••"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Register As</label>
              <select className="form-select" value={regRole} onChange={(e) => setRegRole(e.target.value)}>
                <option value="user">Normal User (Report & Find)</option>
                <option value="org_admin">Organization Administrator</option>
              </select>
            </div>

            {regRole === 'org_admin' && (
              <div className="form-group">
                <label className="form-label">Associate Organization</label>
                <select className="form-select" value={regOrg} onChange={(e) => setRegOrg(e.target.value)} required>
                  <option value="">-- Select Organization --</option>
                  {organizations.map(org => (
                    <option key={org.id} value={org.id}>{org.name}</option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem' }} disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        )}

        {/* Quick Testing shortcuts Panel */}
        <div style={{
          marginTop: '2.5rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid var(--border-color)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-medium)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            <Info size={14} />
            <span>Developer Quick Login</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <button 
              onClick={() => handleQuickLogin('krishna@smartfind360.com', 'password123')}
              className="btn btn-outline" 
              style={{ fontSize: '0.75rem', padding: '0.4rem', justifyContent: 'flex-start' }}
            >
              👤 User: Krishna
            </button>
            <button 
              onClick={() => handleQuickLogin('sharma.admin@abccollege.edu', 'password123')}
              className="btn btn-outline" 
              style={{ fontSize: '0.75rem', padding: '0.4rem', justifyContent: 'flex-start' }}
            >
              🏢 Admin: Prof. Sharma
            </button>
            <button 
              onClick={() => handleQuickLogin('kumar.staff@abccollege.edu', 'password123')}
              className="btn btn-outline" 
              style={{ fontSize: '0.75rem', padding: '0.4rem', justifyContent: 'flex-start' }}
            >
              👮 Staff: Security Kumar
            </button>
            <button 
              onClick={() => handleQuickLogin('admin@smartfind360.com', 'password123')}
              className="btn btn-outline" 
              style={{ fontSize: '0.75rem', padding: '0.4rem', justifyContent: 'flex-start' }}
            >
              ⚙️ Super Admin
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
