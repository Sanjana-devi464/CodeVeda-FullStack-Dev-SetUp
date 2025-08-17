import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';
import { useAuth } from '../../context/AuthContext';
import '../Auth/AuthForms.css';

interface HeaderProps {
  apiStatus: 'connecting' | 'online' | 'offline';
}

const Header: React.FC<HeaderProps> = ({ apiStatus }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const getUserInitials = (name: string | undefined): string => {
    if (!name || typeof name !== 'string') {
      return 'U';
    }
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getStatusIcon = () => {
    switch (apiStatus) {
      case 'online':
        return 'fas fa-circle text-success';
      case 'offline':
        return 'fas fa-circle text-error';
      default:
        return 'fas fa-circle text-warning';
    }
  };

  const getStatusText = () => {
    switch (apiStatus) {
      case 'online':
        return 'Online';
      case 'offline':
        return 'Offline';
      default:
        return 'Connecting...';
    }
  };

  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    <header className="header">
      <h1>
        <i className="fas fa-server"></i> REST API Dashboard
      </h1>
      <div className="header-right">
        <div className="api-status">
          <span className={`status-indicator status-${apiStatus}`}>
            <i className={getStatusIcon()}></i> {getStatusText()}
          </span>
        </div>
        <div className="auth-section">
          {user ? (
            <div className="user-profile">
              <button
                className="user-profile-button"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                title={`Logged in as ${user.name || 'User'}`}
              >
                <div className="user-avatar">
                  {getUserInitials(user.name)}
                </div>
                <div className="user-info">
                  <div className="user-name">{user.name || 'User'}</div>
                </div>
                <div className="chevron-indicator">
                  <i className={`fas fa-chevron-${showUserDropdown ? 'up' : 'down'}`}></i>
                </div>
              </button>

              {showUserDropdown && (
                <div className="user-dropdown">
                  <div className="dropdown-header">
                    <div className="user-details">
                      <div className="user-avatar-large">
                        {getUserInitials(user.name)}
                      </div>
                      <div className="user-details-text">
                        <h3>{user.name || 'User'}</h3>
                        <p>{user.email || 'No email provided'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="dropdown-content">
                    <div className="user-stats">
                      <div className="stat-item">
                        <i className="fas fa-calendar-alt"></i>
                        <span>Member since {user.createdAt ? new Date(user.createdAt).getFullYear() : 'Unknown'}</span>
                      </div>
                      <div className="stat-item">
                        <i className="fas fa-clock"></i>
                        <span>Last login: Recent</span>
                      </div>
                      <div className="stat-item">
                        <i className="fas fa-shield-check"></i>
                        <span>Account Status: Active</span>
                      </div>
                    </div>
                  </div>

                  <div className="dropdown-actions">
                    <button 
                      className="dropdown-button settings-btn"
                      onClick={() => setShowUserDropdown(false)}
                    >
                      <i className="fas fa-cog"></i>
                      Settings
                    </button>
                    <button 
                      className="dropdown-button logout-btn"
                      onClick={() => {
                        logout();
                        setShowUserDropdown(false);
                      }}
                    >
                      <i className="fas fa-sign-out-alt"></i>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button 
              className="login-btn"
              onClick={handleLoginClick}
            >
              <i className="fas fa-sign-in-alt"></i> Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
