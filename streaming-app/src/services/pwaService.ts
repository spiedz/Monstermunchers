/**
 * PWA Service
 * Manages Progressive Web App functionality
 */

interface PWAFeatures {
  isInstalled: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  canInstall: boolean;
  hasServiceWorker: boolean;
  isOnline: boolean;
}

interface InstallPromptEvent {
  platforms: string[];
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

class PWAService {
  private installPrompt: InstallPromptEvent | null = null;
  private listeners: Map<string, Function[]> = new Map();

  constructor() {
    this.initializeServiceWorker();
    this.setupEventListeners();
  }

  /**
   * Get PWA features and capabilities
   */
  getFeatures(): PWAFeatures {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                        (window.navigator as any).standalone ||
                        document.referrer.includes('android-app://');
    
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    const isAndroid = /Android/.test(navigator.userAgent);
    
    return {
      isInstalled: isStandalone,
      isStandalone,
      isIOS,
      isAndroid,
      canInstall: !!this.installPrompt,
      hasServiceWorker: 'serviceWorker' in navigator,
      isOnline: navigator.onLine
    };
  }

  /**
   * Install the PWA
   */
  async install(): Promise<boolean> {
    if (!this.installPrompt) {
      throw new Error('Install prompt not available');
    }

    try {
      await this.installPrompt.prompt();
      const { outcome } = await this.installPrompt.userChoice;
      
      if (outcome === 'accepted') {
        this.emit('installed', { success: true });
        return true;
      } else {
        this.emit('installDismissed', { success: false });
        return false;
      }
    } catch (error) {
      console.error('PWA install error:', error);
      this.emit('installError', { error });
      return false;
    } finally {
      this.installPrompt = null;
    }
  }

  /**
   * Show iOS install instructions
   */
  showIOSInstructions(): void {
    const instructions = `
      To install MonsterMunchers on iOS:
      
      1. Tap the Share button (📤) in Safari
      2. Scroll down and tap "Add to Home Screen"
      3. Tap "Add" to confirm
      
      You'll then have the full app experience!
    `;
    
    alert(instructions);
  }

  /**
   * Check if app can be installed
   */
  canBeInstalled(): boolean {
    return !!this.installPrompt;
  }

  /**
   * Get install prompt platforms
   */
  getInstallPlatforms(): string[] {
    return this.installPrompt?.platforms || [];
  }

  /**
   * Register event listener
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  /**
   * Remove event listener
   */
  off(event: string, callback: Function): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Emit event to listeners
   */
  private emit(event: string, data?: any): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  /**
   * Initialize service worker
   */
  private async initializeServiceWorker(): Promise<void> {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('✅ Service Worker registered:', registration);
        
        // Listen for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                this.emit('updateAvailable', { registration });
              }
            });
          }
        });
        
      } catch (error) {
        console.error('❌ Service Worker registration failed:', error);
      }
    }
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    // Listen for install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.installPrompt = e as any;
      this.emit('installPromptAvailable', { platforms: this.installPrompt?.platforms || [] });
    });

    // Listen for app installed
    window.addEventListener('appinstalled', () => {
      this.installPrompt = null;
      this.emit('installed', { success: true });
    });

    // Listen for online/offline
    window.addEventListener('online', () => {
      this.emit('online', { isOnline: true });
    });

    window.addEventListener('offline', () => {
      this.emit('offline', { isOnline: false });
    });

    // Listen for visibility changes
    document.addEventListener('visibilitychange', () => {
      this.emit('visibilityChange', { 
        isVisible: !document.hidden,
        isHidden: document.hidden 
      });
    });
  }

  /**
   * Update service worker
   */
  async updateServiceWorker(): Promise<void> {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.update();
      }
    }
  }

  /**
   * Skip waiting for service worker
   */
  async skipWaiting(): Promise<void> {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    }
  }

  /**
   * Get app usage statistics
   */
  getUsageStats(): {
    installTime: number | null;
    lastUsed: number;
    sessionCount: number;
    totalTime: number;
  } {
    const installTime = localStorage.getItem('pwa-install-time');
    const lastUsed = parseInt(localStorage.getItem('pwa-last-used') || '0');
    const sessionCount = parseInt(localStorage.getItem('pwa-session-count') || '0');
    const totalTime = parseInt(localStorage.getItem('pwa-total-time') || '0');

    return {
      installTime: installTime ? parseInt(installTime) : null,
      lastUsed,
      sessionCount,
      totalTime
    };
  }

  /**
   * Track app usage
   */
  trackUsage(): void {
    const now = Date.now();
    const lastUsed = parseInt(localStorage.getItem('pwa-last-used') || '0');
    const sessionCount = parseInt(localStorage.getItem('pwa-session-count') || '0');
    const totalTime = parseInt(localStorage.getItem('pwa-total-time') || '0');

    // Update last used
    localStorage.setItem('pwa-last-used', now.toString());

    // Increment session count if it's been more than 30 minutes
    if (now - lastUsed > 30 * 60 * 1000) {
      localStorage.setItem('pwa-session-count', (sessionCount + 1).toString());
    }

    // Track session time
    const sessionStart = parseInt(sessionStorage.getItem('pwa-session-start') || now.toString());
    const sessionTime = now - sessionStart;
    localStorage.setItem('pwa-total-time', (totalTime + sessionTime).toString());
    sessionStorage.setItem('pwa-session-start', now.toString());
  }

  /**
   * Request notification permission
   */
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      throw new Error('Notifications not supported');
    }

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission;
    }

    return Notification.permission;
  }

  /**
   * Show notification
   */
  showNotification(title: string, options?: NotificationOptions): void {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        ...options
      });
    }
  }

  /**
   * Share content
   */
  async share(data: ShareData): Promise<boolean> {
    if (navigator.share) {
      try {
        await navigator.share(data);
        return true;
      } catch (error) {
        console.error('Share failed:', error);
        return false;
      }
    }
    return false;
  }
}

// Export singleton instance
export const pwaService = new PWAService();
export default pwaService;
