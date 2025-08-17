// Enhanced Authentication Component with Role-Based Access
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { ApiService } from '../../services/apiService';
import './AuthComponent.css';

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  age?: number;
}

const AuthComponent: React.FC = () => {
  const { state, login, logout, isAdmin, isModerator } = useAppContext();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [loginData, setLoginData] = useState<LoginData>({
    email: '',
    password: ''
  });
  
  const [registerData, setRegisterData] = useState<RegisterData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: undefined
  });

  // Set token in API service when auth state changes
  useEffect(() => {
    if (state.auth.token) {
      ApiService.setAuthToken(state.auth.token);
    } else {
      ApiService.clearAuthToken();
    }
  }, [state.auth.token]);

  // Clear error when switching between login/register
  useEffect(() => {
    setError(null);
  }, [isLogin]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await ApiService.login(loginData);
      
      if (response.success && response.data) {
        login(response.data.user, response.data.token, response.data.expiresIn || 3600);
        
        // Clear form
        setLoginData({ email: '', password: '' });
      } else {
        setError(response.message || 'Login failed');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation
    if (registerData.password !== registerData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (registerData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      const { confirmPassword, ...dataToSend } = registerData;
      const response = await ApiService.register(dataToSend);
      
      if (response.success && response.data) {
        // Auto-login after successful registration
        if (response.data.token) {
          login(response.data.user, response.data.token, response.data.expiresIn || 3600);
        } else {
          setIsLogin(true);
          setError('Registration successful! Please log in.');
        }
        
        // Clear form
        setRegisterData({
          name: '',
          email: '',
          password: '',
          confirmPassword: '',
          age: undefined
        });
      } else {
        setError(response.message || 'Registration failed');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await ApiService.post('/auth/logout', {});
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      logout();
      setLoading(false);
    }
  };

  // If user is authenticated, show user profile
  if (state.auth.isAuthenticated && state.auth.user) {
    const { user } = state.auth;
    
    return (
      <div className="auth-container">
        <div className="user-profile">
          <div className="profile-header">
            <h2>Welcome, {user.name}!</h2>
            <div className="user-badge">
              <span className={`role-badge role-${user.role}`}>
                {user.role?.toUpperCase()}
              </span>
            </div>
          </div>
          
          <div className="profile-info">
            <div className="info-item">
              <label>Email:</label>
              <span>{user.email}</span>
            </div>
            {user.age && (
              <div className="info-item">
                <label>Age:</label>
                <span>{user.age}</span>
              </div>
            )}
            <div className="info-item">
              <label>Role:</label>
              <span className="role-text">{user.role}</span>
            </div>
            {user.lastLogin && (
              <div className="info-item">
                <label>Last Login:</label>
                <span>{new Date(user.lastLogin).toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="permissions-info">
            <h3>Your Permissions:</h3>
            <ul className="permissions-list">
              <li className="permission-item">
                ✅ View products and users
              </li>
              <li className="permission-item">
                ✅ Create and edit your own content
              </li>
              {isModerator() && (
                <li className="permission-item moderate">
                  🛡️ Moderate content (edit/delete others' posts)
                </li>
              )}
              {isAdmin() && (
                <li className="permission-item admin">
                  👑 Full administrative access
                </li>
              )}
            </ul>
          </div>

          <div className="auth-actions">
            <button 
              onClick={handleLogout} 
              disabled={loading}
              className="logout-btn"
            >
              {loading ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authentication form
  return (
    <div className="auth-container">
      <div className="auth-form">
        <div className="auth-header">
          <h2>{isLogin ? 'Sign In' : 'Create Account'}</h2>
          <p className="auth-subtitle">
            {isLogin 
              ? 'Welcome back! Please sign in to your account.' 
              : 'Join us today and start managing your data.'}
          </p>
        </div>

        {error && (
          <div className="error-message">
            <span>⚠️ {error}</span>
          </div>
        )}

        <form onSubmit={isLogin ? handleLogin : handleRegister}>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="name">Full Name *</label>
              <input
                type="text"
                id="name"
                value={registerData.name}
                onChange={(e) => setRegisterData(prev => ({ ...prev, name: e.target.value }))}
                required
                disabled={loading}
                placeholder="Enter your full name"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address *</label>
            <input
              type="email"
              id="email"
              value={isLogin ? loginData.email : registerData.email}
              onChange={(e) => {
                if (isLogin) {
                  setLoginData(prev => ({ ...prev, email: e.target.value }));
                } else {
                  setRegisterData(prev => ({ ...prev, email: e.target.value }));
                }
              }}
              required
              disabled={loading}
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password *</label>
            <input
              type="password"
              id="password"
              value={isLogin ? loginData.password : registerData.password}
              onChange={(e) => {
                if (isLogin) {
                  setLoginData(prev => ({ ...prev, password: e.target.value }));
                } else {
                  setRegisterData(prev => ({ ...prev, password: e.target.value }));
                }
              }}
              required
              disabled={loading}
              placeholder={isLogin ? "Enter your password" : "Create a password (min. 6 characters)"}
              minLength={isLogin ? undefined : 6}
            />
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password *</label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  required
                  disabled={loading}
                  placeholder="Confirm your password"
                />
              </div>

              <div className="form-group">
                <label htmlFor="age">Age (optional)</label>
                <input
                  type="number"
                  id="age"
                  min="13"
                  max="120"
                  value={registerData.age || ''}
                  onChange={(e) => setRegisterData(prev => ({ 
                    ...prev, 
                    age: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                  disabled={loading}
                  placeholder="Enter your age"
                />
              </div>
            </>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="auth-submit-btn"
          >
            {loading 
              ? (isLogin ? 'Signing in...' : 'Creating account...') 
              : (isLogin ? 'Sign In' : 'Create Account')
            }
          </button>
        </form>

        <div className="auth-switch">
          <p>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              disabled={loading}
              className="switch-btn"
            >
              {isLogin ? 'Sign up here' : 'Sign in here'}
            </button>
          </p>
        </div>

        <div className="demo-info">
          <h4>Demo Accounts:</h4>
          <div className="demo-accounts">
            <div className="demo-account">
              <strong>Admin:</strong> admin@example.com / admin123
            </div>
            <div className="demo-account">
              <strong>User:</strong> user@example.com / user123
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthComponent;
