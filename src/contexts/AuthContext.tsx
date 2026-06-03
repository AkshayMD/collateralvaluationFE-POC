/**
 * Authentication Context
 * Manages authentication state and provides auth functions
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCurrentUser, logoutRemote } from '../services/api/authService';
import { getVTrackAccessToken, clearVTrackSessionTokens } from '../utils/authToken';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  /**
   * Check authentication status on mount
   */
  useEffect(() => {
    checkAuth();
  }, []);

  /**
   * Check if user is authenticated
   */
  const checkAuth = async () => {
    try {
      const token = getVTrackAccessToken();
      if (!token) {
        setLoading(false);
        setIsAuthenticated(false);
        return;
      }

      const userData = await getCurrentUser();
      setUser(userData);
      setIsAuthenticated(true);
    } catch (error) {
      clearVTrackSessionTokens();
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Set user after login
   */
  const setUserData = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  /**
   * Logout user (server session + local tokens)
   */
  const logout = async () => {
    await logoutRemote();
    clearVTrackSessionTokens();
    setUser(null);
    setIsAuthenticated(false);
  };

  /**
   * Refresh user data
   */
  const refreshUser = async () => {
    try {
      const userData = await getCurrentUser();
      setUser(userData);
    } catch (error) {
      await logout();
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    setUserData,
    logout,
    refreshUser,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

