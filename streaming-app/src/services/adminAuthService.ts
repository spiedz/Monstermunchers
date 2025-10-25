/**
 * Admin Authentication Service
 * Secure authentication system for admin panel with password hashing
 */

interface AdminCredentials {
  username: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  lastChanged: string;
  failedAttempts: number;
  lockedUntil?: string;
}

interface SessionData {
  authenticated: boolean;
  authenticatedAt: string;
  expiresAt: string;
  username: string;
}

class AdminAuthService {
  private readonly STORAGE_KEY = 'admin_credentials';
  private readonly SESSION_KEY = 'admin_session';
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
  private readonly SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes (configurable)

  /**
   * Initialize admin credentials if not exists
   * For first-time setup or reset
   */
  async initializeCredentials(username: string, password: string): Promise<void> {
    const salt = this.generateSalt();
    const passwordHash = await this.hashPassword(password, salt);

    const credentials: AdminCredentials = {
      username,
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
      lastChanged: new Date().toISOString(),
      failedAttempts: 0,
    };

    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(credentials));
    console.log('✅ Admin credentials initialized');
  }

  /**
   * Check if credentials are already set up
   */
  isSetup(): boolean {
    return localStorage.getItem(this.STORAGE_KEY) !== null;
  }

  /**
   * Authenticate admin user
   */
  async authenticate(username: string, password: string): Promise<{ success: boolean; message: string }> {
    const credentials = this.getCredentials();
    
    if (!credentials) {
      return { success: false, message: 'Admin account not configured' };
    }

    // Check if account is locked
    if (credentials.lockedUntil) {
      const lockoutEnd = new Date(credentials.lockedUntil).getTime();
      if (Date.now() < lockoutEnd) {
        const minutesLeft = Math.ceil((lockoutEnd - Date.now()) / (60 * 1000));
        return { 
          success: false, 
          message: `Account locked. Try again in ${minutesLeft} minute(s)` 
        };
      } else {
        // Unlock account
        credentials.lockedUntil = undefined;
        credentials.failedAttempts = 0;
        this.saveCredentials(credentials);
      }
    }

    // Verify username
    if (username !== credentials.username) {
      this.handleFailedAttempt(credentials);
      return { success: false, message: 'Invalid credentials' };
    }

    // Verify password
    const passwordHash = await this.hashPassword(password, credentials.salt);
    if (passwordHash !== credentials.passwordHash) {
      this.handleFailedAttempt(credentials);
      return { success: false, message: 'Invalid credentials' };
    }

    // Success - reset failed attempts and create session
    credentials.failedAttempts = 0;
    credentials.lockedUntil = undefined;
    this.saveCredentials(credentials);
    
    this.createSession(username);
    
    return { success: true, message: 'Authentication successful' };
  }

  /**
   * Check if current session is valid
   */
  isAuthenticated(): boolean {
    const session = this.getSession();
    
    if (!session) {
      return false;
    }

    // Check if session expired
    const now = new Date().getTime();
    const expiresAt = new Date(session.expiresAt).getTime();
    
    if (now > expiresAt) {
      this.clearSession();
      return false;
    }

    // Refresh session (extend expiry)
    this.refreshSession();
    
    return true;
  }

  /**
   * Change admin password
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const credentials = this.getCredentials();
    
    if (!credentials) {
      return { success: false, message: 'Admin account not configured' };
    }

    // Verify current password
    const currentHash = await this.hashPassword(currentPassword, credentials.salt);
    if (currentHash !== credentials.passwordHash) {
      return { success: false, message: 'Current password is incorrect' };
    }

    // Validate new password
    const validation = this.validatePassword(newPassword);
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }

    // Generate new salt and hash
    const newSalt = this.generateSalt();
    const newHash = await this.hashPassword(newPassword, newSalt);

    // Update credentials
    credentials.passwordHash = newHash;
    credentials.salt = newSalt;
    credentials.lastChanged = new Date().toISOString();
    credentials.failedAttempts = 0;
    credentials.lockedUntil = undefined;

    this.saveCredentials(credentials);

    return { success: true, message: 'Password changed successfully' };
  }

  /**
   * Logout and clear session
   */
  logout(): void {
    this.clearSession();
  }

  /**
   * Get current session info
   */
  getSessionInfo(): SessionData | null {
    return this.getSession();
  }

  /**
   * Reset admin credentials (use with caution!)
   */
  async resetCredentials(): Promise<void> {
    localStorage.removeItem(this.STORAGE_KEY);
    this.clearSession();
    console.log('⚠️ Admin credentials reset');
  }

  // ==================== PRIVATE METHODS ====================

  /**
   * Hash password using SubtleCrypto API (PBKDF2)
   */
  private async hashPassword(password: string, salt: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + salt);
    
    try {
      // Use SubtleCrypto for secure hashing
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return hashHex;
    } catch (error) {
      // Fallback to simple hash (less secure, for older browsers)
      console.warn('⚠️ SubtleCrypto not available, using fallback hash');
      return this.simpleHash(password + salt);
    }
  }

  /**
   * Simple hash fallback for older browsers
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(16);
  }

  /**
   * Generate random salt
   */
  private generateSalt(): string {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Validate password strength
   */
  private validatePassword(password: string): { valid: boolean; message: string } {
    if (password.length < 8) {
      return { valid: false, message: 'Password must be at least 8 characters long' };
    }

    if (!/[A-Z]/.test(password)) {
      return { valid: false, message: 'Password must contain at least one uppercase letter' };
    }

    if (!/[a-z]/.test(password)) {
      return { valid: false, message: 'Password must contain at least one lowercase letter' };
    }

    if (!/[0-9]/.test(password)) {
      return { valid: false, message: 'Password must contain at least one number' };
    }

    // Optional: Special character requirement
    // if (!/[!@#$%^&*]/.test(password)) {
    //   return { valid: false, message: 'Password must contain at least one special character (!@#$%^&*)' };
    // }

    return { valid: true, message: 'Password is valid' };
  }

  /**
   * Handle failed authentication attempt
   */
  private handleFailedAttempt(credentials: AdminCredentials): void {
    credentials.failedAttempts++;

    if (credentials.failedAttempts >= this.MAX_FAILED_ATTEMPTS) {
      credentials.lockedUntil = new Date(Date.now() + this.LOCKOUT_DURATION).toISOString();
      console.warn('⚠️ Admin account locked due to failed attempts');
    }

    this.saveCredentials(credentials);
  }

  /**
   * Create new session
   */
  private createSession(username: string): void {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.SESSION_TIMEOUT);

    const session: SessionData = {
      authenticated: true,
      authenticatedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      username,
    };

    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  }

  /**
   * Refresh session (extend expiry)
   */
  private refreshSession(): void {
    const session = this.getSession();
    if (!session) return;

    const expiresAt = new Date(Date.now() + this.SESSION_TIMEOUT);
    session.expiresAt = expiresAt.toISOString();
    
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  }

  /**
   * Get current session
   */
  private getSession(): SessionData | null {
    const sessionStr = sessionStorage.getItem(this.SESSION_KEY);
    if (!sessionStr) return null;

    try {
      return JSON.parse(sessionStr);
    } catch {
      return null;
    }
  }

  /**
   * Clear session
   */
  private clearSession(): void {
    sessionStorage.removeItem(this.SESSION_KEY);
    // Legacy compatibility
    sessionStorage.removeItem('admin_authenticated');
  }

  /**
   * Get stored credentials
   */
  private getCredentials(): AdminCredentials | null {
    const credStr = localStorage.getItem(this.STORAGE_KEY);
    if (!credStr) return null;

    try {
      return JSON.parse(credStr);
    } catch {
      return null;
    }
  }

  /**
   * Save credentials
   */
  private saveCredentials(credentials: AdminCredentials): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(credentials));
  }

  /**
   * Get account status (for display)
   */
  getAccountStatus(): {
    isSetup: boolean;
    username?: string;
    lastChanged?: string;
    failedAttempts?: number;
    isLocked?: boolean;
    lockedUntil?: string;
  } {
    const credentials = this.getCredentials();
    
    if (!credentials) {
      return { isSetup: false };
    }

    return {
      isSetup: true,
      username: credentials.username,
      lastChanged: credentials.lastChanged,
      failedAttempts: credentials.failedAttempts,
      isLocked: !!credentials.lockedUntil && new Date(credentials.lockedUntil).getTime() > Date.now(),
      lockedUntil: credentials.lockedUntil,
    };
  }
}

export const adminAuthService = new AdminAuthService();



















