import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ApiService } from '../services/apiService';
import { ToastType } from '../types';
import Header from '../components/Header/Header';
import Navigation from '../components/Navigation/Navigation';
import UsersTab from '../components/Users/UsersTab';
import ProductsTab from '../components/Products/ProductsTab';
import ApiInfoTab from '../components/ApiInfo/ApiInfoTab';
import Toast from '../components/Toast/Toast';
import ConfirmModal from '../components/ConfirmModal/ConfirmModal';
import './DashboardPage.css';

const DashboardPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const { state, dispatch } = useAppContext();
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastType, setToastType] = useState<ToastType>('info');
  const [showToast, setShowToastVisible] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState<string>('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmCallback, setConfirmCallback] = useState<(() => void) | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  const checkApiStatus = useCallback(async () => {
    try {
      dispatch({ type: 'SET_API_STATUS', payload: 'connecting' });
      await ApiService.checkHealth();
      dispatch({ type: 'SET_API_STATUS', payload: 'online' });
    } catch (error) {
      console.error('API health check failed:', error);
      dispatch({ type: 'SET_API_STATUS', payload: 'offline' });
    }
  }, [dispatch]);

  const loadInitialData = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // Load users
      try {
        const usersResponse = await ApiService.getUsers();
        if (usersResponse.success && usersResponse.data) {
          dispatch({ type: 'SET_USERS', payload: usersResponse.data });
        }
      } catch (error) {
        console.error('Failed to load users:', error);
      }

      // Load products
      try {
        const productsResponse = await ApiService.getProducts();
        if (productsResponse.success && productsResponse.data) {
          dispatch({ type: 'SET_PRODUCTS', payload: productsResponse.data });
        }
      } catch (error) {
        console.error('Failed to load products:', error);
      }
    } catch (error) {
      console.error('Failed to load initial data:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) {
      checkApiStatus();
      loadInitialData();
    }
  }, [isAuthenticated, checkApiStatus, loadInitialData]);

  const showToastMessage = useCallback((message: string, type: ToastType = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setShowToastVisible(true);
  }, []);

  const hideToast = useCallback(() => {
    setShowToastVisible(false);
  }, []);

  const showConfirm = useCallback((message: string, callback: () => void) => {
    setConfirmMessage(message);
    setConfirmCallback(() => callback);
    setShowConfirmModal(true);
  }, []);

  const hideConfirm = useCallback(() => {
    setShowConfirmModal(false);
    setConfirmCallback(null);
  }, []);

  const handleConfirm = useCallback(() => {
    if (confirmCallback) {
      confirmCallback();
    }
    hideConfirm();
  }, [confirmCallback, hideConfirm]);

  const renderActiveTab = () => {
    switch (state.activeTab) {
      case 'users':
        return (
          <UsersTab
            showToast={showToastMessage}
            showConfirm={showConfirm}
          />
        );
      case 'products':
        return (
          <ProductsTab
            showToast={showToastMessage}
            showConfirm={showConfirm}
          />
        );
      case 'api':
        return <ApiInfoTab />;
      default:
        return <UsersTab showToast={showToastMessage} showConfirm={showConfirm} />;
    }
  };

  // Show loading screen while checking authentication
  if (!isAuthenticated) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner">
          <i className="fas fa-spinner fa-spin"></i>
          <p>Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <Header apiStatus={state.apiStatus} />
        
        <div className="dashboard-welcome">
          <div className="welcome-content">
            <div className="welcome-left">
              <div className="user-avatar-large">
                <i className="fas fa-user"></i>
              </div>
              <div className="welcome-text">
                <h2>Welcome back, {user?.name || 'User'}!</h2>
                <p>Manage your application with our comprehensive dashboard.</p>
              </div>
            </div>
            <div className="welcome-right">
              <div className="dashboard-illustration">
                <div className="floating-card card-1">
                  <i className="fas fa-chart-line"></i>
                </div>
                <div className="floating-card card-2">
                  <i className="fas fa-users"></i>
                </div>
                <div className="floating-card card-3">
                  <i className="fas fa-box"></i>
                </div>
              </div>
              <div className="user-role-badge">
                <i className="fas fa-shield-alt"></i>
                <span>Role: {user?.role || 'user'}</span>
              </div>
            </div>
          </div>
        </div>

        <Navigation 
          activeTab={state.activeTab}
          setActiveTab={(tab) => dispatch({ type: 'SET_ACTIVE_TAB', payload: tab })}
        />
        
        <main className="dashboard-main">
          {state.loading ? (
            <div className="main-loading">
              <div className="loading-spinner">
                <i className="fas fa-spinner fa-spin"></i>
                <p>Loading data...</p>
              </div>
            </div>
          ) : (
            renderActiveTab()
          )}
        </main>
      </div>

      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={hideToast}
        />
      )}

      {showConfirmModal && (
        <ConfirmModal
          isOpen={showConfirmModal}
          message={confirmMessage}
          onConfirm={handleConfirm}
          onCancel={hideConfirm}
        />
      )}
    </div>
  );
};

export default DashboardPage;
