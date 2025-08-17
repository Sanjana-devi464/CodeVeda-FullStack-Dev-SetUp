import React, { useEffect, useRef, memo } from 'react';
import { ToastType } from '../../types';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
  duration?: number;
  id?: string;
}

const Toast: React.FC<ToastProps> = memo(({ message, type, onClose, duration = 5000, id }) => {
  const timerRef = useRef<NodeJS.Timeout>();

  // Ensure message is always a string to prevent [object Object] display
  const safeMessage = typeof message === 'string' ? message : 
                     typeof message === 'object' ? JSON.stringify(message) : 
                     String(message);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      onClose();
    }, duration);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [onClose, duration]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return 'fas fa-check-circle';
      case 'error':
        return 'fas fa-exclamation-circle';
      case 'warning':
        return 'fas fa-exclamation-triangle';
      case 'info':
        return 'fas fa-info-circle';
      default:
        return 'fas fa-info-circle';
    }
  };

  const handleMouseEnter = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  };

  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      onClose();
    }, duration);
  };

  return (
    <div 
      className={`toast toast-${type}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-toast-id={id}
      role="alert"
      {...(type === 'error' ? { 'aria-live': 'assertive' } : { 'aria-live': 'polite' })}
      aria-atomic="true"
    >
      <div className="toast-content">
        <i className={getIcon()}></i>
        <span>{safeMessage}</span>
      </div>
      <button 
        className="toast-close" 
        onClick={onClose}
        aria-label="Close notification"
        title="Close notification"
      >
        <i className="fas fa-times"></i>
      </button>
    </div>
  );
});

Toast.displayName = 'Toast';

export default Toast;
