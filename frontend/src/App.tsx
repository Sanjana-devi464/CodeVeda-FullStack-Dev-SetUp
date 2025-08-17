import React, { useState } from 'react';
import './App.css';
import { useAppContext } from './context/AppContext';
// NOTE: Routing now handled in index.tsx with providers. This component represents legacy tab-based UI.
import { ToastType } from './types';
import Header from './components/Header/Header';
import Navigation from './components/Navigation/Navigation';
import UsersTab from './components/Users/UsersTab';
import ProductsTab from './components/Products/ProductsTab';
import ApiInfoTab from './components/ApiInfo/ApiInfoTab';
import AuthComponent from './components/Auth/AuthComponent';
import WebSocketTab from './components/WebSocket/WebSocketTab';
import Toast from './components/Toast/Toast';
import ConfirmModal from './components/ConfirmModal/ConfirmModal';

// Main Application Content Component
const AppContent: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<ToastType>('info');
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    message: '',
    onConfirm: () => {}
  });

  // Helper functions for toast and modal
  const showToast = (message: string, type: ToastType = 'info') => {
    setToastMessage(message);
    setToastType(type);
  };

  const showConfirm = (message: string, callback: () => void) => {
    setConfirmModal({
      isOpen: true,
      message,
      onConfirm: callback
    });
  };

  const closeConfirm = () => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }));
  };

  const handleTabChange = (tab: string) => {
    dispatch({ type: 'SET_ACTIVE_TAB', payload: tab });
  };

  // Show authentication screen if not logged in
  if (!state.auth.isAuthenticated) {
    return (
      <div className="app">
        <AuthComponent />
        {toastMessage && (
          <Toast 
            message={toastMessage} 
            type={toastType} 
            onClose={() => setToastMessage(null)} 
          />
        )}
        {state.error && (
          <Toast 
            message={state.error} 
            type="error" 
            onClose={() => dispatch({ type: 'SET_ERROR', payload: null })} 
          />
        )}
      </div>
    );
  }

  // Show main application if authenticated
  return (
    <div className="app">
      <Header apiStatus={state.apiStatus} />
      <div className="app-container">
        <Navigation 
          activeTab={state.activeTab} 
          setActiveTab={handleTabChange}
        />
        <main className="app-content">
          {state.activeTab === 'users' && (
            <UsersTab 
              showToast={showToast} 
              showConfirm={showConfirm}
            />
          )}
          {state.activeTab === 'products' && (
            <ProductsTab 
              showToast={showToast} 
              showConfirm={showConfirm}
            />
          )}
          {state.activeTab === 'api' && <ApiInfoTab />}
          {state.activeTab === 'websocket' && (
            <WebSocketTab 
              showToast={showToast}
            />
          )}
          {state.activeTab === 'auth' && <AuthComponent />}
        </main>
      </div>
      
      {/* Toast notifications */}
      {toastMessage && (
        <Toast 
          message={toastMessage} 
          type={toastType} 
          onClose={() => setToastMessage(null)} 
        />
      )}
      {state.error && (
        <Toast 
          message={state.error} 
          type="error" 
          onClose={() => dispatch({ type: 'SET_ERROR', payload: null })} 
        />
      )}
      
      {/* Confirmation modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        message={confirmModal.message}
        onConfirm={() => {
          confirmModal.onConfirm();
          closeConfirm();
        }}
        onCancel={closeConfirm}
      />
    </div>
  );
};

// Main App Component with Context Provider
// Legacy export (unused in new router setup)
export default AppContent;
