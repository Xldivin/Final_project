import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService, User } from '@/lib/authService';
import { formatApiError } from '@/lib/errorUtils';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state by validating cookie
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Call /auth/me endpoint - if cookie is valid, backend will return user
        const response = await authService.getCurrentUser();
        setUser(response.user);
        authService.saveUser(response.user);
      } catch (error) {
        console.warn('Failed to validate session:', error);
        // Cookie either invalid or expired, user remains null
        authService.clearAuth();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await authService.login(email, password);
      // Token is now stored in HttpOnly cookie automatically by backend
      setUser(response.user);
      authService.saveUser(response.user);
      authService.saveToken(response.token);
      return response.user;
    } catch (error) {
      authService.clearAuth();
      setUser(null);
      throw error;
    }
  };

  const signup = async (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string
  ) => {
    try {
      await authService.signup(name, email, password, passwordConfirmation);
      // After signup, auto-login the user
      const loginResponse = await authService.login(email, password);
      setUser(loginResponse.user);
      authService.saveUser(loginResponse.user);
      authService.saveToken(loginResponse.token);
      return loginResponse.user;
    } catch (error) {
      authService.clearAuth();
      setUser(null);

      // If signup succeeded but login failed, provide a more specific error
      if (error?.status === 422 && error?.errors?.email?.[0]?.includes('already exists')) {
        throw {
          ...error,
          message: 'Account created successfully, but automatic login failed. Please try logging in manually.'
        };
      }

      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always clear local state regardless of API call success
      authService.clearAuth();
      setUser(null);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    signup,
    logout,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
