import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {jwtDecode} from 'jwt-decode';
import api from '../utils/api';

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
  const [companyName, setCompanyName] = useState(null);
  const [loading, setLoading] = useState(true);

  // Update document title when company name changes
  useEffect(() => {
    if (companyName) {
      document.title = `Mini ERP Sistem - ${companyName}`;
    } else if (user) {
      document.title = 'Mini ERP Sistem';
    } else {
      document.title = 'Mini ERP Sistem - Prijava';
    }
  }, [companyName, user]);

  // Fetch company name when user has company_id
  const fetchCompanyName = useCallback(async (companyId, token) => {
    if (!companyId) {
      setCompanyName(null);
      return;
    }
    try {
      const response = await api.get(`/companies/${companyId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (response.data && response.data.name) {
        setCompanyName(response.data.name);
      }
    } catch (error) {
      console.error('Error fetching company:', error);
      setCompanyName(null);
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      
      if (token && storedUser) {
        try {
          const decoded = jwtDecode(token);
          // Check if token expired
          if (decoded.exp * 1000 < Date.now()) {
            logout();
          } else {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            // Fetch company name immediately with the token
            if (parsedUser.company_id) {
              await fetchCompanyName(parsedUser.company_id, token);
            }
          }
        } catch (error) {
          logout();
        }
      }
      setLoading(false);
    };
    
    initAuth();
  }, [fetchCompanyName]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { access_token, user: userData } = response.data;
      
      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      
      // Fetch company name immediately after login
      if (userData.company_id) {
        await fetchCompanyName(userData.company_id, access_token);
      }
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Greška pri prijavljivanju'
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      const { access_token, user: newUser } = response.data;
      
      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(newUser));
      setUser(newUser);
      
      if (newUser.company_id) {
        await fetchCompanyName(newUser.company_id, access_token);
      }
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Greška pri registraciji'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCompanyName(null);
    document.title = 'Mini ERP Sistem - Prijava';
  };

  const isSuperAdmin = () => user?.role === 'SUPER_ADMIN';
  const isCompanyAdmin = () => user?.role === 'COMPANY_ADMIN' || user?.role === 'SUPER_ADMIN';
  const hasCompany = () => user?.company_id !== null;

  return (
    <AuthContext.Provider
      value={{
        user,
        companyName,
        loading,
        login,
        register,
        logout,
        isSuperAdmin,
        isCompanyAdmin,
        hasCompany
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
