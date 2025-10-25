/**
 * Watchlist Service
 * Manages user's watchlist and favorites using localStorage
 */

import { toastService } from './toastService';

export interface WatchlistItem {
  id: number;
  title: string;
  type: 'movie' | 'tv';
  posterPath: string | null;
  releaseDate?: string;
  rating?: number;
  overview?: string;
  addedAt: number; // timestamp
}

class WatchlistService {
  private readonly STORAGE_KEY = 'monstermunchers_watchlist';

  /**
   * Get all watchlist items
   */
  getWatchlist(): WatchlistItem[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];
      
      const items = JSON.parse(data);
      
      // Sort by most recently added
      return items.sort((a: WatchlistItem, b: WatchlistItem) => b.addedAt - a.addedAt);
    } catch (error) {
      console.error('Failed to load watchlist:', error);
      return [];
    }
  }

  /**
   * Add item to watchlist
   */
  addToWatchlist(item: Omit<WatchlistItem, 'addedAt'>): boolean {
    try {
      const watchlist = this.getWatchlist();
      
      // Check if already exists
      if (watchlist.some(w => w.id === item.id && w.type === item.type)) {
        console.log('Item already in watchlist');
        toastService.info(`"${item.title}" is already in your watchlist`);
        return false;
      }

      // Add with timestamp
      const newItem: WatchlistItem = {
        ...item,
        addedAt: Date.now()
      };

      watchlist.unshift(newItem); // Add to beginning
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(watchlist));
      
      // Dispatch custom event to update header badge
      window.dispatchEvent(new Event('watchlistUpdated'));
      
      console.log('✅ Added to watchlist:', item.title);
      toastService.success(`✓ Added "${item.title}" to your watchlist`);
      return true;
    } catch (error) {
      console.error('Failed to add to watchlist:', error);
      return false;
    }
  }

  /**
   * Remove item from watchlist
   */
  removeFromWatchlist(id: number, type: 'movie' | 'tv'): boolean {
    try {
      const watchlist = this.getWatchlist();
      const itemToRemove = watchlist.find(item => item.id === id && item.type === type);
      const filtered = watchlist.filter(item => !(item.id === id && item.type === type));
      
      if (filtered.length === watchlist.length) {
        console.log('Item not found in watchlist');
        return false;
      }

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
      
      // Dispatch custom event to update header badge
      window.dispatchEvent(new Event('watchlistUpdated'));
      
      console.log('✅ Removed from watchlist');
      if (itemToRemove) {
        toastService.success(`✓ Removed "${itemToRemove.title}" from your watchlist`);
      }
      return true;
    } catch (error) {
      console.error('Failed to remove from watchlist:', error);
      toastService.error('Failed to remove from watchlist');
      return false;
    }
  }

  /**
   * Check if item is in watchlist
   */
  isInWatchlist(id: number, type: 'movie' | 'tv'): boolean {
    const watchlist = this.getWatchlist();
    return watchlist.some(item => item.id === id && item.type === type);
  }

  /**
   * Toggle item in watchlist (add if not present, remove if present)
   */
  toggleWatchlist(item: Omit<WatchlistItem, 'addedAt'>): boolean {
    if (this.isInWatchlist(item.id, item.type)) {
      return !this.removeFromWatchlist(item.id, item.type); // Return false if removed
    } else {
      return this.addToWatchlist(item);
    }
  }

  /**
   * Get watchlist count
   */
  getWatchlistCount(): number {
    return this.getWatchlist().length;
  }

  /**
   * Get watchlist by type
   */
  getWatchlistByType(type: 'movie' | 'tv'): WatchlistItem[] {
    return this.getWatchlist().filter(item => item.type === type);
  }

  /**
   * Clear entire watchlist
   */
  clearWatchlist(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      
      // Dispatch custom event to update header badge
      window.dispatchEvent(new Event('watchlistUpdated'));
      
      console.log('✅ Watchlist cleared');
    } catch (error) {
      console.error('Failed to clear watchlist:', error);
    }
  }

  /**
   * Search watchlist
   */
  searchWatchlist(query: string): WatchlistItem[] {
    const watchlist = this.getWatchlist();
    const lowerQuery = query.toLowerCase();
    
    return watchlist.filter(item =>
      item.title.toLowerCase().includes(lowerQuery) ||
      item.overview?.toLowerCase().includes(lowerQuery)
    );
  }
}

// Export singleton instance
export const watchlistService = new WatchlistService();

