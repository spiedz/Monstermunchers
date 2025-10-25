// Utility functions for managing watch progress data

export interface WatchProgress {
  watched: number;
  duration: number;
  lastUpdated: number;
}

export interface MediaProgressData {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  poster_path?: string;
  backdrop_path?: string;
  release_date?: string;
  progress: WatchProgress;
  lastUpdated: number;
}

export const getWatchProgress = (source: 'vidlink' | 'vidzee'): Record<string, MediaProgressData> => {
  try {
    const storageKey = source === 'vidlink' ? 'vidLinkProgress' : 'vidZeeProgress';
    const data = localStorage.getItem(storageKey);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error(`Failed to get ${source} watch progress:`, error);
    return {};
  }
};

export const saveWatchProgress = (
  source: 'vidlink' | 'vidzee',
  mediaKey: string,
  data: MediaProgressData
): void => {
  try {
    const storageKey = source === 'vidlink' ? 'vidLinkProgress' : 'vidZeeProgress';
    const existingData = getWatchProgress(source);
    existingData[mediaKey] = data;
    localStorage.setItem(storageKey, JSON.stringify(existingData));
  } catch (error) {
    console.error(`Failed to save ${source} watch progress:`, error);
  }
};

export const removeWatchProgress = (
  source: 'vidlink' | 'vidzee',
  mediaKey: string
): void => {
  try {
    const storageKey = source === 'vidlink' ? 'vidLinkProgress' : 'vidZeeProgress';
    const existingData = getWatchProgress(source);
    delete existingData[mediaKey];
    localStorage.setItem(storageKey, JSON.stringify(existingData));
  } catch (error) {
    console.error(`Failed to remove ${source} watch progress:`, error);
  }
};

export const clearAllWatchProgress = (): void => {
  try {
    localStorage.removeItem('vidLinkProgress');
    localStorage.removeItem('vidZeeProgress');
  } catch (error) {
    console.error('Failed to clear watch progress:', error);
  }
};

export const getProgressPercentage = (progress: WatchProgress): number => {
  if (!progress || progress.duration === 0) return 0;
  return (progress.watched / progress.duration) * 100;
};

export const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export const isWatchingInProgress = (progress: WatchProgress): boolean => {
  if (!progress) return false;
  const percentage = getProgressPercentage(progress);
  return percentage > 5 && percentage < 95; // Consider it "in progress" if between 5% and 95%
};



















































