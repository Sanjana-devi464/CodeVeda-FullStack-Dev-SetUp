import React from 'react';
import { useAppContext } from '../../context/AppContext';
import './Navigation.css';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const { state, isAdmin } = useAppContext();
  
  const tabs = [
    { id: 'users', label: 'Users', icon: 'fas fa-users' },
    { id: 'products', label: 'Products', icon: 'fas fa-box' },
    { id: 'api', label: 'API Info', icon: 'fas fa-info-circle' },
    { id: 'websocket', label: 'WebSocket', icon: 'fas fa-satellite-dish' },
    { id: 'auth', label: 'Profile', icon: 'fas fa-user' },
  ];

  // Add admin-only tabs
  if (isAdmin()) {
    tabs.push({ id: 'admin', label: 'Admin', icon: 'fas fa-cog' });
  }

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

  return (
    <nav className="nav-tabs">
      <div className="nav-header">
        <div className="user-info">
          <div className="user-avatar">
            {state.auth.user?.name ? (
              <span>{getUserInitials(state.auth.user.name)}</span>
            ) : (
              <i className="fas fa-user"></i>
            )}
          </div>
          <div className="user-details">
            <span className="user-name">{state.auth.user?.name || 'User'}</span>
            <span className={`user-role role-${state.auth.user?.role || 'user'}`}>
              {(state.auth.user?.role || 'user').toUpperCase()}
            </span>
          </div>
        </div>
      </div>
      
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => setActiveTab(tab.id)}
        >
          <i className={tab.icon}></i> {tab.label}
        </button>
      ))}
    </nav>
  );
};

export default Navigation;
