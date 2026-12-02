import React from 'react';
import { useApp } from './context/AppContext.jsx';

// Import Layout Components
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import SmartAssistant from './components/SmartAssistant.jsx';

// Import Pages
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ReportItem from './pages/ReportItem.jsx';
import MatchesList from './pages/MatchesList.jsx';
import ChatPage from './pages/ChatPage.jsx';
import OrgDashboard from './pages/OrgDashboard.jsx';
import SuperAdminDashboard from './pages/SuperAdminDashboard.jsx';
import Search from './pages/Search.jsx';

export default function App() {
  const { user, activePage } = useApp();

  const renderActivePage = () => {
    switch (activePage) {
      case 'landing':
        return <LandingPage />;
      case 'login':
        return <LoginPage />;
      case 'dashboard':
        return <Dashboard />;
      case 'report':
        return <ReportItem />;
      case 'search':
        return <Search />;
      case 'matches':
        return <MatchesList />;
      case 'chat':
        return <ChatPage />;
      case 'org':
        return <OrgDashboard />;
      case 'super':
        return <SuperAdminDashboard />;
      case 'staff-management':
        return <OrgDashboard />; // Renders OrgDashboard directly showing staff table
      default:
        return <Dashboard />;
    }
  };

  const isPublicPage = activePage === 'landing' || activePage === 'login';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top Header Navbar */}
      <Navbar />

      <div style={{ display: 'flex', flexGrow: 1 }}>
        {/* Render Sidebar Navigation only for Authenticated users on private dashboards */}
        {user && !isPublicPage && <Sidebar />}

        <main style={{
          flexGrow: 1,
          padding: !user || isPublicPage ? '0' : '2.5rem',
          marginLeft: !user || isPublicPage ? '0' : 'var(--sidebar-width)',
          backgroundColor: 'var(--bg-app)',
          minHeight: 'calc(100vh - var(--header-height))',
          transition: 'var(--transition-normal)'
        }}>
          {renderActivePage()}
        </main>
      </div>

      {/* Floating AI Smart Assistant Overlay */}
      {user && <SmartAssistant />}
    </div>
  );
}
