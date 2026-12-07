import React, { createContext, useState, useEffect, useContext } from 'react';
import { api } from '../utils/api.js';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activePage, setActivePage] = useState('landing'); // 'landing' | 'login' | 'dashboard' | 'report' | 'search' | 'matches' | 'chat' | 'claims'
  const [notifications, setNotifications] = useState([]);
  
  // Navigation tracking parameters
  const [currentItemId, setCurrentItemId] = useState(null);
  const [currentMatchId, setCurrentMatchId] = useState(null);
  const [currentClaimId, setCurrentClaimId] = useState(null);
  const [currentItemType, setCurrentItemType] = useState('lost'); // 'lost' | 'found'
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'

  // Authenticate token on mount
  useEffect(() => {
    if (token) {
      checkAuth();
    }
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
    setActivePage('dashboard');
  };

  const register = async (regData) => {
    const data = await api.register(regData);
    localStorage.setItem('smartfind_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setActivePage('dashboard');
  };

  const logout = () => {
    localStorage.removeItem('smartfind_token');
    setToken(null);
    setUser(null);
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

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        activePage,
        notifications,
        currentItemId,
        currentMatchId,
        currentClaimId,
        currentItemType,
        authMode,
        setAuthMode,
        login,
        register,
        logout,
        setPage,
        fetchNotifications,
        markNotifRead
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
