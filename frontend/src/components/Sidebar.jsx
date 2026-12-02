import React from 'react';
import { useApp } from '../context/AppContext.jsx';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Search, 
  HelpCircle, 
  Map, 
  MessageSquare, 
  FolderSearch, 
  FileCheck, 
  Users, 
  Building2, 
  History,
  AlertTriangle
} from 'lucide-react';

export default function Sidebar() {
  const { activePage, setPage, getActiveRole, getActiveOrgId } = useApp();
  const role = getActiveRole();

  const handleNavClick = (page, params = {}) => {
    setPage(page, params);
  };

  const navItemStyle = (pageName) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    color: activePage === pageName ? 'var(--primary-color)' : 'var(--text-medium)',
    backgroundColor: activePage === pageName ? 'var(--primary-light)' : 'transparent',
    fontWeight: activePage === pageName ? 700 : 500,
    fontSize: '0.9rem',
    cursor: 'pointer',
    transition: 'var(--transition-fast)',
    border: 'none',
    width: '100%',
    textAlign: 'left'
  });

  return (
    <aside style={{
      width: 'var(--sidebar-width)',
      height: 'calc(100vh - var(--header-height))',
      backgroundColor: '#ffffff',
      borderRight: '1px solid var(--border-color)',
      padding: '1.5rem 1rem',
      position: 'fixed',
      top: 'var(--header-height)',
      left: 0,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      zIndex: 90
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        
        {/* ================= USER VIEWS ================= */}
        {role === 'user' && (
          <>
            <button onClick={() => handleNavClick('dashboard')} style={navItemStyle('dashboard')}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </button>
            
            <button onClick={() => handleNavClick('report', { itemType: 'lost' })} style={navItemStyle('report')}>
              <PlusCircle size={18} />
              <span>Report Lost Item</span>
            </button>
            
            <button onClick={() => handleNavClick('search')} style={navItemStyle('search')}>
              <Search size={18} />
              <span>Search Database</span>
            </button>

            <button onClick={() => handleNavClick('matches')} style={navItemStyle('matches')}>
              <FolderSearch size={18} />
              <span>Potential Matches</span>
            </button>

            <button onClick={() => handleNavClick('chat')} style={navItemStyle('chat')}>
              <MessageSquare size={18} />
              <span>Active Chats</span>
            </button>

            <button onClick={() => handleNavClick('claims')} style={navItemStyle('claims')}>
              <FileCheck size={18} />
              <span>My Claims</span>
            </button>
          </>
        )}

        {/* ================= STAFF / ORG ADMIN VIEWS ================= */}
        {['staff', 'org_admin'].includes(role) && (
          <>
            <button onClick={() => handleNavClick('dashboard')} style={navItemStyle('dashboard')}>
              <LayoutDashboard size={18} />
              <span>Org Dashboard</span>
            </button>
            
            <button onClick={() => handleNavClick('search')} style={navItemStyle('search')}>
              <Search size={18} />
              <span>Inspect All Items</span>
            </button>

            <button onClick={() => handleNavClick('claims')} style={navItemStyle('claims')}>
              <FileCheck size={18} />
              <span>Verify Claims</span>
            </button>

            <button onClick={() => handleNavClick('org')} style={navItemStyle('org')}>
              <Map size={18} />
              <span>Hotspots & Maps</span>
            </button>

            {role === 'org_admin' && (
              <button onClick={() => handleNavClick('staff-management')} style={navItemStyle('staff-management')}>
                <Users size={18} />
                <span>Manage Staff</span>
              </button>
            )}
          </>
        )}

        {/* ================= SUPER ADMIN VIEWS ================= */}
        {role === 'super_admin' && (
          <>
            <button onClick={() => handleNavClick('dashboard')} style={navItemStyle('dashboard')}>
              <LayoutDashboard size={18} />
              <span>Global Overview</span>
            </button>

            <button onClick={() => handleNavClick('super')} style={navItemStyle('super')}>
              <Building2 size={18} />
              <span>Organizations</span>
            </button>

            <button onClick={() => handleNavClick('search')} style={navItemStyle('search')}>
              <Search size={18} />
              <span>Search Database</span>
            </button>
            
            <button onClick={() => handleNavClick('flagged-items')} style={navItemStyle('flagged-items')}>
              <AlertTriangle size={18} />
              <span>Security Flags</span>
            </button>
          </>
        )}

      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
        <button onClick={() => handleNavClick('about')} style={navItemStyle('about')}>
          <HelpCircle size={18} />
          <span>Help & Support</span>
        </button>
      </div>
    </aside>
  );
}
