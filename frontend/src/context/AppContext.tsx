// Global App Context using React Context API with Enhanced Authentication
import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';

// Enhanced types for our application state
export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  age?: number;
  role?: 'user' | 'moderator' | 'admin';
  isActive?: boolean;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  _id?: string;
  name: string;
  price: number;
  description?: string;
  category?: string;
  createdBy?: string;
  createdAt?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  sessionExpiry: number | null;
}

export interface AppState {
  users: User[];
  products: Product[];
  loading: boolean;
  error: string | null;
  apiStatus: 'connecting' | 'online' | 'offline';
  activeTab: string;
  auth: AuthState;
}

// Enhanced action types
export type AppAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_API_STATUS'; payload: 'connecting' | 'online' | 'offline' }
  | { type: 'SET_ACTIVE_TAB'; payload: string }
  | { type: 'SET_USERS'; payload: User[] }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: { id: string; user: Partial<User> } }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'SET_PRODUCTS'; payload: Product[] }
  | { type: 'ADD_PRODUCT'; payload: Product }
  | { type: 'UPDATE_PRODUCT'; payload: { id: string; product: Partial<Product> } }
  | { type: 'DELETE_PRODUCT'; payload: string }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string; expiresIn: number } }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_AUTH_USER'; payload: Partial<User> }
  | { type: 'SESSION_EXPIRED' };

// Enhanced initial state
const initialState: AppState = {
  users: [],
  products: [],
  loading: false,
  error: null,
  apiStatus: 'connecting',
  activeTab: 'users',
  auth: {
    isAuthenticated: false,
    user: null,
    token: null,
    sessionExpiry: null
  }
};

// Reducer function
const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    
    case 'SET_API_STATUS':
      return { ...state, apiStatus: action.payload };
    
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload };
    
    case 'SET_USERS':
      return { ...state, users: action.payload };
    
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };
    
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map(user =>
          user._id === action.payload.id
            ? { ...user, ...action.payload.user }
            : user
        ),
      };
    
    case 'DELETE_USER':
      return {
        ...state,
        users: state.users.filter(user => user._id !== action.payload),
      };
    
    case 'SET_PRODUCTS':
      return { ...state, products: action.payload };
    
    case 'ADD_PRODUCT':
      return { ...state, products: [...state.products, action.payload] };
    
    case 'UPDATE_PRODUCT':
      return {
        ...state,
        products: state.products.map(product =>
          product._id === action.payload.id
            ? { ...product, ...action.payload.product }
            : product
        ),
      };
    
    case 'DELETE_PRODUCT':
      return {
        ...state,
        products: state.products.filter(product => product._id !== action.payload),
      };
    
    // Enhanced authentication actions
    case 'LOGIN_SUCCESS':
      const expiryTime = Date.now() + (action.payload.expiresIn * 1000);
      // Store token in localStorage for persistence
      localStorage.setItem('authToken', action.payload.token);
      localStorage.setItem('authUser', JSON.stringify(action.payload.user));
      localStorage.setItem('sessionExpiry', expiryTime.toString());
      
      return {
        ...state,
        auth: {
          isAuthenticated: true,
          user: action.payload.user,
          token: action.payload.token,
          sessionExpiry: expiryTime
        },
        error: null
      };
    
    case 'LOGOUT':
      // Clear localStorage
      localStorage.removeItem('authToken');
      localStorage.removeItem('authUser');
      localStorage.removeItem('sessionExpiry');
      
      return {
        ...state,
        auth: {
          isAuthenticated: false,
          user: null,
          token: null,
          sessionExpiry: null
        },
        users: [], // Clear sensitive data
        error: null
      };
    
    case 'UPDATE_AUTH_USER':
      const updatedUser = state.auth.user ? { ...state.auth.user, ...action.payload } : null;
      if (updatedUser) {
        localStorage.setItem('authUser', JSON.stringify(updatedUser));
      }
      
      return {
        ...state,
        auth: {
          ...state.auth,
          user: updatedUser
        }
      };
    
    case 'SESSION_EXPIRED':
      localStorage.removeItem('authToken');
      localStorage.removeItem('authUser');
      localStorage.removeItem('sessionExpiry');
      
      return {
        ...state,
        auth: {
          isAuthenticated: false,
          user: null,
          token: null,
          sessionExpiry: null
        },
        error: 'Session expired. Please log in again.'
      };

    default:
      return state;
  }
};

// Enhanced Context with authentication helpers
const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  login: (user: User, token: string, expiresIn: number) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  isAdmin: () => boolean;
  isModerator: () => boolean;
  canEdit: (resourceUserId?: string) => boolean;
} | null>(null);

// Enhanced Provider component with session management
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Auto-login from localStorage on app start
  useEffect(() => {
    const initializeAuth = () => {
      const token = localStorage.getItem('authToken');
      const userStr = localStorage.getItem('authUser');
      const expiryStr = localStorage.getItem('sessionExpiry');
      
      if (token && userStr && expiryStr) {
        const expiry = parseInt(expiryStr);
        const now = Date.now();
        
        if (now < expiry) {
          // Session is still valid
          try {
            const user = JSON.parse(userStr);
            const expiresIn = Math.floor((expiry - now) / 1000);
            dispatch({
              type: 'LOGIN_SUCCESS',
              payload: { user, token, expiresIn }
            });
          } catch (error) {
            console.error('Error parsing stored user data:', error);
            // Clear corrupted data
            localStorage.removeItem('authToken');
            localStorage.removeItem('authUser');
            localStorage.removeItem('sessionExpiry');
          }
        } else {
          // Session expired
          dispatch({ type: 'SESSION_EXPIRED' });
        }
      }
    };

    initializeAuth();
  }, []);

  // Auto-logout when session expires
  useEffect(() => {
    if (state.auth.sessionExpiry && state.auth.isAuthenticated) {
      const timeUntilExpiry = state.auth.sessionExpiry - Date.now();
      
      if (timeUntilExpiry > 0) {
        const timeoutId = setTimeout(() => {
          dispatch({ type: 'SESSION_EXPIRED' });
        }, timeUntilExpiry);
        
        return () => clearTimeout(timeoutId);
      } else {
        // Already expired
        dispatch({ type: 'SESSION_EXPIRED' });
      }
    }
  }, [state.auth.sessionExpiry, state.auth.isAuthenticated]);

  // Enhanced context value with authentication helpers
  const contextValue = {
    state,
    dispatch,
    // Helper functions for common authentication operations
    login: (user: User, token: string, expiresIn: number) => {
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token, expiresIn } });
    },
    logout: () => {
      dispatch({ type: 'LOGOUT' });
    },
    updateUser: (updates: Partial<User>) => {
      dispatch({ type: 'UPDATE_AUTH_USER', payload: updates });
    },
    isAdmin: () => state.auth.user?.role === 'admin',
    isModerator: () => state.auth.user?.role === 'moderator' || state.auth.user?.role === 'admin',
    canEdit: (resourceUserId?: string) => {
      if (!state.auth.user) return false;
      if (state.auth.user.role === 'admin') return true;
      if (state.auth.user.role === 'moderator') return true;
      return resourceUserId === state.auth.user._id;
    }
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook to use the context
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

export default AppContext;
