import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('careerpilot_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('careerpilot_token') || null);
  const [isLoading, setIsLoading] = useState(true);

  // Re-fetch current user on app boot to ensure validity and get fresh status
  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      const storedToken = localStorage.getItem('careerpilot_token');
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await authService.getMe();
        if (isMounted && res.success && res.data) {
          setUser(res.data.user);
          setProfile(res.data.profile);
          localStorage.setItem('careerpilot_user', JSON.stringify(res.data.user));
        }
      } catch (err) {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          setToken(null);
          localStorage.removeItem('careerpilot_token');
          localStorage.removeItem('careerpilot_user');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    if (res.success && res.data) {
      const { user: loggedInUser, token: authToken, profile: userProfile } = res.data;
      setUser(loggedInUser);
      setProfile(userProfile);
      setToken(authToken);
      localStorage.setItem('careerpilot_token', authToken);
      localStorage.setItem('careerpilot_user', JSON.stringify(loggedInUser));
      return res.data;
    }
    throw new Error(res.message || 'Login failed');
  }, []);

  const register = useCallback(async (registrationData) => {
    const res = await authService.register(registrationData);
    if (res.success && res.data) {
      if (res.data.token) {
        const { user: registeredUser, token: authToken, profile: userProfile } = res.data;
        setUser(registeredUser);
        setProfile(userProfile);
        setToken(authToken);
        localStorage.setItem('careerpilot_token', authToken);
        localStorage.setItem('careerpilot_user', JSON.stringify(registeredUser));
      }
      return res.data;
    }
    throw new Error(res.message || 'Registration failed');
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Proceed with local logout regardless of network error
    } finally {
      setUser(null);
      setProfile(null);
      setToken(null);
      localStorage.removeItem('careerpilot_token');
      localStorage.removeItem('careerpilot_user');
    }
  }, []);

  const updateUser = useCallback((updatedUser, updatedProfile = null) => {
    setUser(updatedUser);
    localStorage.setItem('careerpilot_user', JSON.stringify(updatedUser));
    if (updatedProfile) {
      setProfile(updatedProfile);
    }
  }, []);

  const value = {
    user,
    profile,
    token,
    isAuthenticated: !!token && !!user,
    isLoading,
    login,
    register,
    logout,
    updateUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
