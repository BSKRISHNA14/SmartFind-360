import React, { createContext, useState, useEffect, useContext } from 'react';
import { api } from '../utils/api.js';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activePage, setActivePage] = useState('landing'); // 'landing' | 'login' | 'dashboard' | 'report' | 'matches' | 'chat' | 'claims' | 'org' | 'super' | 'item-details' | 'claim-details'
  const [organizations, setOrganizations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  
  // Navigation tracking parameters
  const [currentItemId, setCurrentItemId] = useState(null);
  const [currentMatchId, setCurrentMatchId] = useState(null);
  const [currentClaimId, setCurrentClaimId] = useState(null);
  const [currentItemType, setCurrentItemType] = useState('lost'); // 'lost' | 'found'
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'

  // Dynamic role override to test all interfaces on the fly
  const [simulatedRole, setSimulatedRole] = useState(null);

  // Authenticate token on mount
  useEffect(() => {
    if (token) {
      checkAuth();
    }
    loadOrgs();
  }, [token]);

  // Periodically fetch notifications if logged in
  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const checkAuth = async () => {
    try {
      const profile = await api.getMe();
      setUser(profile);
    } catch (err) {
      console.error('Session expired or invalid token:', err.message);
      logout();
    }
  };

  const loadOrgs = async () => {
    try {
      const list = await api.getOrgs();
      setOrganizations(list);
    } catch (err) {
      console.error('Error fetching organizations:', err.message);
    }
  };

  const fetchNotifications = async () => {
    try {
      const list = await api.getNotifications();
      setNotifications(list);
    } catch (err) {
      console.error('Error loading notifications:', err.message);
    }
  };

  const markNotifRead = async (id) => {
    try {
      await api.markNotifRead(id);
      fetchNotifications();
    } catch (err) {
      console.error('Error marking notification read:', err.message);
    }
  };

  const login = async (email, password) => {
    const data = await api.login(email, password);
    localStorage.setItem('smartfind_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setSimulatedRole(null); // Reset override on fresh login
    setActivePage('dashboard');
  };

  const register = async (regData) => {
    const data = await api.register(regData);
    localStorage.setItem('smartfind_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setSimulatedRole(null);
    setActivePage('dashboard');
  };

  const logout = () => {
    localStorage.removeItem('smartfind_token');
    setToken(null);
    setUser(null);
    setSimulatedRole(null);
    setActivePage('landing');
  };

  const setPage = (pageName, params = {}) => {
    setActivePage(pageName);
    if (params.itemId) setCurrentItemId(params.itemId);
    if (params.matchId) setCurrentMatchId(params.matchId);
    if (params.claimId) setCurrentClaimId(params.claimId);
    if (params.itemType) setCurrentItemType(params.itemType);
    if (params.authMode) setAuthMode(params.authMode);
  };

  // Get active role (either real or simulated)
  const getActiveRole = () => {
    if (simulatedRole) return simulatedRole;
    return user ? user.role : null;
  };

  // Get active organization ID (simulated or real)
  const getActiveOrgId = () => {
    if (simulatedRole) {
      // Return predefined org IDs based on role
      if (simulatedRole === 'super_admin') return null;
      return 1; // Default to ABC College (ID 1) for simulation
    }
    return user ? user.organization_id : null;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        activePage,
        organizations,
        notifications,
        currentItemId,
        currentMatchId,
        currentClaimId,
        currentItemType,
        authMode,
        setAuthMode,
        simulatedRole,
        login,
        register,
        logout,
        setPage,
        fetchNotifications,
        markNotifRead,
        getActiveRole,
        getActiveOrgId,
        setSimulatedRole
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
