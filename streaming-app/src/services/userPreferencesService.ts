/**
 * User Preferences Service
 * Manages user preferences like preferred streaming source using localStorage
 */

interface UserPreferences {
  preferredSource?: string;
  preferredQuality?: string;
  autoPlay?: boolean;
  volume?: number;
}

const STORAGE_KEY = 'monstermunchers_preferences';

// Detect if user is on mobile
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

const DEFAULT_PREFERENCES: UserPreferences = {
  preferredSource: 'monstermunchers-filemoon', // * MonsterMunchers self-hosted as default (Premium HD)
  preferredQuality: 'hd',
  autoPlay: true,
  volume: 0.8
};

class UserPreferencesService {
  /**
   * Get all user preferences from localStorage
   */
  getPreferences(): UserPreferences {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Merge with defaults to ensure all properties exist
        return { ...DEFAULT_PREFERENCES, ...parsed };
      }
    } catch (error) {
      console.warn('Failed to load user preferences:', error);
    }
    return DEFAULT_PREFERENCES;
  }

  /**
   * Save user preferences to localStorage
   */
  savePreferences(preferences: Partial<UserPreferences>): void {
    try {
      const current = this.getPreferences();
      const updated = { ...current, ...preferences };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      
      if (process.env.NODE_ENV === 'development') {
        console.log('💾 User preferences saved:', updated);
      }
    } catch (error) {
      console.warn('Failed to save user preferences:', error);
    }
  }

  /**
   * Get the user's preferred streaming source
   */
  getPreferredSource(): string {
    return this.getPreferences().preferredSource || DEFAULT_PREFERENCES.preferredSource!;
  }

  /**
   * Save the user's preferred streaming source
   */
  savePreferredSource(sourceName: string): void {
    this.savePreferences({ preferredSource: sourceName });
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎯 Preferred source updated:', sourceName);
    }
  }

  /**
   * Get auto-play preference
   */
  getAutoPlayPreference(): boolean {
    return this.getPreferences().autoPlay || DEFAULT_PREFERENCES.autoPlay!;
  }

  /**
   * Save auto-play preference
   */
  saveAutoPlayPreference(autoPlay: boolean): void {
    this.savePreferences({ autoPlay });
  }

  /**
   * Get volume preference
   */
  getVolumePreference(): number {
    return this.getPreferences().volume || DEFAULT_PREFERENCES.volume!;
  }

  /**
   * Save volume preference
   */
  saveVolumePreference(volume: number): void {
    this.savePreferences({ volume });
  }

  /**
   * Clear all user preferences (reset to defaults)
   */
  clearPreferences(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
      if (process.env.NODE_ENV === 'development') {
        console.log('🗑️ User preferences cleared');
      }
    } catch (error) {
      console.warn('Failed to clear user preferences:', error);
    }
  }

  /**
   * Check if a source name is valid/available
   */
  isValidSource(sourceName: string): boolean {
    const validSources = ['monstermunchers-filemoon', 'vidking', 'movies111', 'vidzee', 'mapple', 'alternative', 'vidlink'];
    return validSources.includes(sourceName);
  }

  /**
   * Get the best available source from a list of sources based on user preference
   * Priority: MonsterMunchers self-hosted > User preference > Mobile optimized > External fallback
   */
  getBestAvailableSource(availableSources: Array<{ name: string; provider: string; url: string }>): { name: string; provider: string; url: string } | null {
    if (!availableSources || availableSources.length === 0) {
      return null;
    }

    // * PRIORITY 1: Always prioritize MonsterMunchers self-hosted if available (Premium HD)
    const mmSource = availableSources.find(source => source.name === 'monstermunchers-filemoon');
    if (mmSource) {
      if (process.env.NODE_ENV === 'development') {
        console.log('👑 Using MonsterMunchers self-hosted (Premium HD)');
      }
      return mmSource;
    }

    // * PRIORITY 2: Check user's preferred source (if they manually changed it)
    const preferredSource = this.getPreferredSource();
    if (preferredSource !== 'monstermunchers-filemoon') { // Only if user explicitly changed preference
      const preferred = availableSources.find(source => source.name === preferredSource);
      if (preferred) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🎯 Using user preferred source:', preferredSource);
        }
        return preferred;
      }
    }

    // * PRIORITY 3: Mobile optimization (when MonsterMunchers not available)
    const isMobile = window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
      // MOBILE: Prioritize VidZee as default (user said it's perfect on mobile)
      const vidzeeSource = availableSources.find(source => source.name === 'vidzee');
      if (vidzeeSource) {
        if (process.env.NODE_ENV === 'development') {
          console.log('📱 MOBILE: Using VidZee (mobile-optimized)');
        }
        return vidzeeSource;
      }
      
      // Fallback to VidKing on mobile if VidZee not available
      const vidkingSource = availableSources.find(source => source.name === 'vidking');
      if (vidkingSource) {
        if (process.env.NODE_ENV === 'development') {
          console.log('📱 MOBILE: Falling back to VidKing');
        }
        return vidkingSource;
      }
    }

    // * PRIORITY 4: Desktop fallback - use first available source
    if (process.env.NODE_ENV === 'development') {
      console.log('🎯 Using first available source:', availableSources[0].name);
    }
    return availableSources[0];
  }
}

// Export singleton instance
export const userPreferencesService = new UserPreferencesService();
export default userPreferencesService;








