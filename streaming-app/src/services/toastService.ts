/**
 * Toast Notification Service
 * Centralized service for showing toast notifications throughout the app
 */

import toast, { Toaster } from 'react-hot-toast';

class ToastService {
  /**
   * Show success toast
   */
  success(message: string, duration: number = 3000) {
    toast.success(message, {
      duration,
      position: 'bottom-center',
      style: {
        background: '#10b981',
        color: '#fff',
        borderRadius: '12px',
        padding: '16px',
        fontSize: '14px',
        fontWeight: '500',
      },
      iconTheme: {
        primary: '#fff',
        secondary: '#10b981',
      },
    });
  }

  /**
   * Show error toast
   */
  error(message: string, duration: number = 4000) {
    toast.error(message, {
      duration,
      position: 'bottom-center',
      style: {
        background: '#ef4444',
        color: '#fff',
        borderRadius: '12px',
        padding: '16px',
        fontSize: '14px',
        fontWeight: '500',
      },
      iconTheme: {
        primary: '#fff',
        secondary: '#ef4444',
      },
    });
  }

  /**
   * Show info toast
   */
  info(message: string, duration: number = 3000) {
    toast(message, {
      duration,
      position: 'bottom-center',
      icon: 'ℹ️',
      style: {
        background: '#3b82f6',
        color: '#fff',
        borderRadius: '12px',
        padding: '16px',
        fontSize: '14px',
        fontWeight: '500',
      },
    });
  }

  /**
   * Show loading toast
   */
  loading(message: string) {
    return toast.loading(message, {
      position: 'bottom-center',
      style: {
        background: '#6366f1',
        color: '#fff',
        borderRadius: '12px',
        padding: '16px',
        fontSize: '14px',
        fontWeight: '500',
      },
    });
  }

  /**
   * Dismiss a specific toast
   */
  dismiss(toastId: string) {
    toast.dismiss(toastId);
  }

  /**
   * Dismiss all toasts
   */
  dismissAll() {
    toast.dismiss();
  }

  /**
   * Show custom toast
   */
  custom(message: string, options?: any) {
    toast(message, {
      position: 'bottom-center',
      style: {
        background: '#334155',
        color: '#fff',
        borderRadius: '12px',
        padding: '16px',
        fontSize: '14px',
        fontWeight: '500',
      },
      ...options,
    });
  }

  /**
   * Show promise toast (for async operations)
   */
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string;
      error: string;
    }
  ) {
    return toast.promise(
      promise,
      {
        loading: messages.loading,
        success: messages.success,
        error: messages.error,
      },
      {
        position: 'bottom-center',
        style: {
          borderRadius: '12px',
          padding: '16px',
          fontSize: '14px',
          fontWeight: '500',
        },
      }
    );
  }
}

export const toastService = new ToastService();
export { Toaster };












