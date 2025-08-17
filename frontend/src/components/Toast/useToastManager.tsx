import React, { useState, useCallback, useRef } from 'react';
import Toast from './Toast';
import { ToastType } from '../../types';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
  timestamp: number;
}

interface UseToastManagerOptions {
  maxToasts?: number;
  defaultDuration?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

export const useToastManager = (options: UseToastManagerOptions = {}) => {
  const {
    maxToasts = 5,
    defaultDuration = 5000,
    position = 'top-right'
  } = options;

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounter = useRef(0);

  const addToast = useCallback((
    message: string,
    type: ToastType = 'info',
    duration: number = defaultDuration
  ) => {
    const id = `toast-${++toastCounter.current}`;
    const timestamp = Date.now();

    const newToast: ToastItem = {
      id,
      message,
      type,
      duration,
      timestamp
    };

    setToasts(prevToasts => {
      const updatedToasts = [newToast, ...prevToasts];
      
      // Remove oldest toasts if we exceed maxToasts
      if (updatedToasts.length > maxToasts) {
        return updatedToasts.slice(0, maxToasts);
      }
      
      return updatedToasts;
    });

    return id;
  }, [defaultDuration, maxToasts]);

  const removeToast = useCallback((id: string) => {
    setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
  }, []);

  const clearAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const updateToast = useCallback((id: string, updates: Partial<ToastItem>) => {
    setToasts(prevToasts =>
      prevToasts.map(toast =>
        toast.id === id ? { ...toast, ...updates } : toast
      )
    );
  }, []);

  // Specialized toast methods
  const showSuccess = useCallback((message: string, duration?: number) => {
    return addToast(message, 'success', duration);
  }, [addToast]);

  const showError = useCallback((message: string, duration?: number) => {
    return addToast(message, 'error', duration);
  }, [addToast]);

  const showWarning = useCallback((message: string, duration?: number) => {
    return addToast(message, 'warning', duration);
  }, [addToast]);

  const showInfo = useCallback((message: string, duration?: number) => {
    return addToast(message, 'info', duration);
  }, [addToast]);

  const ToastContainer: React.FC = () => (
    <div className={`toast-container toast-container-${position}`}>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          id={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </div>
  );

  return {
    toasts,
    addToast,
    removeToast,
    clearAllToasts,
    updateToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    ToastContainer
  };
};

export default useToastManager;
