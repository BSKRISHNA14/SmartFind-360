import React from 'react';
import { useApp } from '../context/AppContext.jsx';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Search, 
  HelpCircle, 
  MessageSquare, 
  FolderSearch, 
  FileCheck,
  PackageCheck
} from 'lucide-react';

export default function Sidebar() {
  const { activePage, currentItemType, setPage } = useApp();

  const handleNavClick = (page, params = {}) => {
    setPage(page, params);
  };

  const navItemStyle = (isActive) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    color: isActive ? 'var(--primary-color)' : 'var(--text-medium)',
    backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
    fontWeight: isActive ? 700 : 500,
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
        <button onClick={() => handleNavClick('dashboard')} style={navItemStyle(activePage === 'dashboard')}>
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </button>
        
        <button onClick={() => handleNavClick('report', { itemType: 'lost' })} style={navItemStyle(activePage === 'report' && currentItemType === 'lost')}>
          <PlusCircle size={18} />
          <span>Report Lost Item</span>
        </button>

        <button onClick={() => handleNavClick('report', { itemType: 'found' })} style={navItemStyle(activePage === 'report' && currentItemType === 'found')}>
          <PackageCheck size={18} />
          <span>Report Found Item</span>
        </button>
        
        <button onClick={() => handleNavClick('search')} style={navItemStyle(activePage === 'search')}>
          <Search size={18} />
          <span>Search Database</span>
        </button>

        <button onClick={() => handleNavClick('matches')} style={navItemStyle(activePage === 'matches')}>
          <FolderSearch size={18} />
          <span>Potential Matches</span>
        </button>

        <button onClick={() => handleNavClick('chat')} style={navItemStyle(activePage === 'chat')}>
          <MessageSquare size={18} />
          <span>Active Chats</span>
        </button>

        <button onClick={() => handleNavClick('claims')} style={navItemStyle(activePage === 'claims')}>
          <FileCheck size={18} />
          <span>Claims &amp; Approvals</span>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
        <button onClick={() => handleNavClick('landing')} style={navItemStyle(false)}>
          <HelpCircle size={18} />
          <span>How It Works</span>
        </button>
      </div>
    </aside>
  );
}
