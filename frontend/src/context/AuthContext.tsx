import React, { createContext, useContext, useState, useEffect } from 'react';
import { ApiService } from '../services/apiService';
import { ToastType, User as ApiUser } from '../types';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
  lastLogin: string | null;
  createdAt: string;
}

// Helper function to convert API User to AuthUser
const convertToAuthUser = (apiUser: ApiUser): AuthUser => ({
  id: apiUser._id || apiUser.id || '',
  name: apiUser.name,
  email: apiUser.email,
  role: apiUser.role || 'user',
  isActive: apiUser.isActive || true,
  lastLogin: apiUser.lastLogin || null,
  createdAt: apiUser.createdAt || new Date().toISOString(),
});

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (userData: RegisterData) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  updateUser: (userData: Partial<AuthUser>) => Promise<{ success: boolean; message: string }>;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  age?: number;
}

interface AuthProviderProps {
  children: React.ReactNode;
  showToast?: (message: string, type: ToastType) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children, showToast }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!token;

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      setIsLoading(true);
      try {
        const storedToken = localStorage.getItem('auth_token');
        const storedUser = localStorage.getItem('auth_user');

        if (storedToken && storedUser) {
          // Verify token is still valid by making a test request
          try {
            const response = await ApiService.getCurrentUser(storedToken);
            if (response.success && response.data) {
              setToken(storedToken);
              // Handle nested user data structure from backend
              const userData = (response.data as any)?.user || response.data;
              setUser(convertToAuthUser(userData));
              // Update API service with token
              ApiService.setAuthToken(storedToken);
            } else {
              console.warn('Token verification failed - response not successful:', response);
              // Token is invalid, clear storage
              localStorage.removeItem('auth_token');
              localStorage.removeItem('auth_user');
            }
          } catch (error) {
            console.warn('Token verification failed - network/server error:', error);
            // Token verification failed, clear storage
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; message: string }> => {
    try {
      setIsLoading(true);
      const response = await ApiService.login({ email, password });
      
      if (response.success && response.data) {
        const { user: userData, token: authToken } = response.data;
        
        // Store in state
        setUser(convertToAuthUser(userData));
        setToken(authToken);
        
        // Store in localStorage
        localStorage.setItem('auth_token', authToken);
        localStorage.setItem('auth_user', JSON.stringify(userData));
        
        // Set token in API service
        ApiService.setAuthToken(authToken);
        
        showToast?.('Login successful!', 'success');
        return { success: true, message: 'Login successful!' };
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 
                     typeof error === 'string' ? error : 
                     'Login failed';
      showToast?.(message, 'error');
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData): Promise<{ success: boolean; message: string }> => {
    try {
      setIsLoading(true);
      const response = await ApiService.register(userData);
      
      if (response.success && response.data) {
        const { user: newUser, token: authToken } = response.data;
        
        // Store in state
        setUser(convertToAuthUser(newUser));
        setToken(authToken);
        
        // Store in localStorage
        localStorage.setItem('auth_token', authToken);
        localStorage.setItem('auth_user', JSON.stringify(newUser));
        
        // Set token in API service
        ApiService.setAuthToken(authToken);
        
        showToast?.('Registration successful!', 'success');
        return { success: true, message: 'Registration successful!' };
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 
                     typeof error === 'string' ? error : 
                     'Registration failed';
      showToast?.(message, 'error');
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    // Clear state
    setUser(null);
    setToken(null);
    
    // Clear localStorage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    
    // Clear token from API service
    ApiService.clearAuthToken();
    
    showToast?.('Logged out successfully!', 'info');
  };

  const updateUser = async (userData: Partial<AuthUser>): Promise<{ success: boolean; message: string }> => {
    if (!user) {
      return { success: false, message: 'No user logged in' };
    }

    try {
      const response = await ApiService.updateUser(user.id, userData);
      
      if (response.success && response.data) {
        const updatedUser = convertToAuthUser(response.data);
        setUser(updatedUser);
        localStorage.setItem('auth_user', JSON.stringify(updatedUser));
        
        showToast?.('Profile updated successfully!', 'success');
        return { success: true, message: 'Profile updated successfully!' };
      } else {
        throw new Error(response.message || 'Update failed');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Update failed';
      showToast?.(message, 'error');
      return { success: false, message };
    }
  };

  const contextValue: AuthContextType = {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
