import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { Bell, LogOut, User as UserIcon } from 'lucide-react';

export default function Navbar() {
  const { 
    user, 
    logout, 
    notifications, 
    markNotifRead, 
    simulatedRole, 
    setSimulatedRole, 
    setPage,
    activePage
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);

  const unreadCount = notifications.filter(n => n.is_read === 0).length;

  const handleNotifClick = (notif) => {
    markNotifRead(notif.id);
    setShowNotifications(false);
    if (notif.type === 'match') {
      setPage('matches');
    } else if (notif.type === 'chat' || notif.type === 'contact') {
      setPage('chat');
    } else if (notif.type === 'claim') {
      setPage('claims');
    }
  };

  const handleRoleChange = (e) => {
    const roleVal = e.target.value;
    setSimulatedRole(roleVal === 'real' ? null : roleVal);
  };

  return (
    <header style={{
      height: 'var(--header-height)',
      backgroundColor: '#ffffff',
      borderBottom: '1px solid var(--border-color)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 2rem',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      {/* Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }} onClick={() => setPage(user ? 'dashboard' : 'landing')}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          backgroundColor: 'var(--primary-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '1.25rem'
        }}>
          S
        </div>
        <div>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-dark)' }}>SmartFind</span>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--primary-color)' }}>360</span>
        </div>
      </div>

      {/* Center Links (Only displayed when logged out on landing page) */}
      {!user && activePage === 'landing' && (
        <nav style={{ display: 'flex', gap: '2rem', fontFamily: 'var(--font-family)', fontSize: '0.9rem', fontWeight: 500 }}>
          <a href="#" onClick={(e) => { e.preventDefault(); setPage('landing'); }} style={{ color: activePage === 'landing' ? 'var(--primary-color)' : 'var(--text-medium)', textDecoration: 'none', fontWeight: activePage === 'landing' ? 700 : 500 }}>Home</a>
          <a href="#how" style={{ color: 'var(--text-medium)', textDecoration: 'none', transition: 'var(--transition-fast)' }} className="hover-link">How It Works</a>
          <a href="#features" style={{ color: 'var(--text-medium)', textDecoration: 'none', transition: 'var(--transition-fast)' }} className="hover-link">Features</a>
          <a href="#orgs" style={{ color: 'var(--text-medium)', textDecoration: 'none', transition: 'var(--transition-fast)' }} className="hover-link">Organizations</a>
          <a href="#about" style={{ color: 'var(--text-medium)', textDecoration: 'none', transition: 'var(--transition-fast)' }} className="hover-link">About Us</a>
        </nav>
      )}

      {/* Header Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        {user && (
          <>


            {/* Notification Center */}
            <div style={{ position: 'relative' }}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-medium)',
                  position: 'relative',
                  padding: '0.25rem'
                }}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    backgroundColor: 'var(--danger-color)',
                    color: 'white',
                    fontSize: '0.65rem',
                    fontWeight: 'bold',
                    borderRadius: '50%',
                    width: '16px',
                    height: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  width: '320px',
                  backgroundColor: '#ffffff',
                  borderRadius: 'var(--border-radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  border: '1px solid var(--border-color)',
                  marginTop: '0.5rem',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  zIndex: 200
                }}>
                  <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', fontWeight: 700, fontSize: '0.9rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Notifications</span>
                    {unreadCount > 0 && <span style={{ color: 'var(--primary-color)' }}>{unreadCount} new</span>}
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-light)', fontSize: '0.9rem' }}>
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id}
                        onClick={() => handleNotifClick(notif)}
                        style={{
                          padding: '0.75rem 1rem',
                          borderBottom: '1px solid var(--border-color)',
                          cursor: 'pointer',
                          backgroundColor: notif.is_read === 0 ? '#f0f6ff' : 'white',
                          transition: 'var(--transition-fast)'
                        }}
                      >
                        <div style={{ fontSize: '0.85rem', fontWeight: notif.is_read === 0 ? 700 : 500 }}>
                          {notif.title}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', marginTop: '0.15rem' }}>
                          {notif.message}
                        </div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-light)', marginTop: '0.25rem', textAlign: 'right' }}>
                          {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Profile Detail */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary-color)'
              }}>
                <UserIcon size={16} />
              </div>
              <div style={{ fontSize: '0.85rem' }}>
                <div style={{ fontWeight: 700 }}>{user.name}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>
                  {simulatedRole ? `Simulated ${simulatedRole.toUpperCase()}` : user.role.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Logout button */}
            <button 
              onClick={logout}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--danger-color)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                padding: '0.25rem'
              }}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </>
        )}

        {!user && activePage !== 'login' && (
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button 
              onClick={() => setPage('login', { authMode: 'signin' })} 
              className="btn btn-outline"
              style={{ padding: '0.5rem 1.25rem', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, backgroundColor: 'transparent' }}
            >
              Sign In
            </button>
            <button 
              onClick={() => setPage('login', { authMode: 'signup' })} 
              className="btn btn-primary"
              style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
            >
              Sign Up
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
