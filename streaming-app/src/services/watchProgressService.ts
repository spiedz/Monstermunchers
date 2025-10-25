import { EpisodeWatchProgress, SeriesWatchProgress } from '../types/Series';

const STORAGE_KEY = 'monsterMunchers_watchProgress';

// Get all watch progress from localStorage
const getWatchProgress = (): Record<string, SeriesWatchProgress> => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.warn('Failed to parse watch progress from localStorage:', error);
    return {};
  }
};

// Save watch progress to localStorage
const saveWatchProgress = (progress: Record<string, SeriesWatchProgress>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('Failed to save watch progress to localStorage:', error);
  }
};

// Get watch progress for a specific series
export const getSeriesWatchProgress = (seriesId: string): SeriesWatchProgress | null => {
  const allProgress = getWatchProgress();
  return allProgress[seriesId] || null;
};

// Update episode watch progress
export const updateEpisodeProgress = (
  seriesId: string,
  seasonNumber: number,
  episodeNumber: number,
  progress: number,
  duration: number
): void => {
  const allProgress = getWatchProgress();
  let seriesProgress = allProgress[seriesId];

  if (!seriesProgress) {
    seriesProgress = {
      seriesId,
      lastWatchedSeason: seasonNumber,
      lastWatchedEpisode: episodeNumber,
      totalWatchedEpisodes: 0,
      totalEpisodes: 0, // Will be updated when we know the total
      completionPercentage: 0,
      lastWatchedAt: new Date().toISOString(),
      episodes: []
    };
  }

  // Find existing episode progress or create new
  const existingEpisodeIndex = seriesProgress.episodes.findIndex(
    ep => ep.seasonNumber === seasonNumber && ep.episodeNumber === episodeNumber
  );

  const episodeProgress: EpisodeWatchProgress = {
    seriesId,
    seasonNumber,
    episodeNumber,
    progress: Math.min(100, Math.max(0, progress)), // Clamp between 0-100
    watchedAt: new Date().toISOString(),
    duration
  };

  if (existingEpisodeIndex >= 0) {
    seriesProgress.episodes[existingEpisodeIndex] = episodeProgress;
  } else {
    seriesProgress.episodes.push(episodeProgress);
  }

  // Update series-level progress
  seriesProgress.lastWatchedSeason = seasonNumber;
  seriesProgress.lastWatchedEpisode = episodeNumber;
  seriesProgress.lastWatchedAt = new Date().toISOString();

  // Calculate total watched episodes (episodes with >80% progress)
  const watchedEpisodes = seriesProgress.episodes.filter(ep => ep.progress >= 80);
  seriesProgress.totalWatchedEpisodes = watchedEpisodes.length;

  // Calculate completion percentage
  if (seriesProgress.totalEpisodes > 0) {
    seriesProgress.completionPercentage = Math.round((seriesProgress.totalWatchedEpisodes / seriesProgress.totalEpisodes) * 100);
  }

  // Save to localStorage
  allProgress[seriesId] = seriesProgress;
  saveWatchProgress(allProgress);

  console.log('📺 Updated watch progress for series:', seriesId, 'season:', seasonNumber, 'episode:', episodeNumber, 'progress:', progress);
};

// Mark episode as completed (100% watched)
export const markEpisodeCompleted = (
  seriesId: string,
  seasonNumber: number,
  episodeNumber: number,
  duration: number
): void => {
  updateEpisodeProgress(seriesId, seasonNumber, episodeNumber, 100, duration);
};

// Get progress for specific episode
export const getEpisodeProgress = (
  seriesId: string,
  seasonNumber: number,
  episodeNumber: number
): EpisodeWatchProgress | null => {
  const seriesProgress = getSeriesWatchProgress(seriesId);
  if (!seriesProgress) return null;

  return seriesProgress.episodes.find(
    ep => ep.seasonNumber === seasonNumber && ep.episodeNumber === episodeNumber
  ) || null;
};

// Get next episode to watch for a series
export const getNextEpisode = (seriesId: string, seasons: any[]): { season: number; episode: number } | null => {
  const seriesProgress = getSeriesWatchProgress(seriesId);
  if (!seriesProgress) {
    // Start from season 1, episode 1
    return seasons.length > 0 ? { season: 1, episode: 1 } : null;
  }

  // Find the next unwatched episode
  for (const season of seasons) {
    for (const episode of season.episodes) {
      const episodeProgress = getEpisodeProgress(seriesId, season.seasonNumber, episode.episodeNumber);
      
      if (!episodeProgress || episodeProgress.progress < 80) {
        return {
          season: season.seasonNumber,
          episode: episode.episodeNumber
        };
      }
    }
  }

  // All episodes watched
  return null;
};

// Get continue watching items (recently watched series with unwatched episodes)
export const getContinueWatchingItems = (): SeriesWatchProgress[] => {
  const allProgress = getWatchProgress();
  const continueWatching: SeriesWatchProgress[] = [];

  for (const seriesId in allProgress) {
    const seriesProgress = allProgress[seriesId];
    
    // Only include if there's recent activity (within last 30 days)
    const lastWatched = new Date(seriesProgress.lastWatchedAt);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    if (lastWatched > thirtyDaysAgo && seriesProgress.completionPercentage < 100) {
      continueWatching.push(seriesProgress);
    }
  }

  // Sort by last watched date (most recent first)
  return continueWatching.sort((a, b) => 
    new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime()
  );
};

// Update total episodes for a series
export const updateSeriesTotalEpisodes = (seriesId: string, totalEpisodes: number): void => {
  const allProgress = getWatchProgress();
  let seriesProgress = allProgress[seriesId];

  if (!seriesProgress) {
    seriesProgress = {
      seriesId,
      lastWatchedSeason: 0,
      lastWatchedEpisode: 0,
      totalWatchedEpisodes: 0,
      totalEpisodes: totalEpisodes,
      completionPercentage: 0,
      lastWatchedAt: new Date().toISOString(),
      episodes: []
    };
  } else {
    seriesProgress.totalEpisodes = totalEpisodes;
    
    // Recalculate completion percentage
    if (totalEpisodes > 0) {
      seriesProgress.completionPercentage = Math.round((seriesProgress.totalWatchedEpisodes / totalEpisodes) * 100);
    }
  }

  allProgress[seriesId] = seriesProgress;
  saveWatchProgress(allProgress);
};

// Remove watch progress for a series
export const removeSeriesProgress = (seriesId: string): void => {
  const allProgress = getWatchProgress();
  delete allProgress[seriesId];
  saveWatchProgress(allProgress);
};

// Get watch statistics
export const getWatchStatistics = () => {
  const allProgress = getWatchProgress();
  const seriesCount = Object.keys(allProgress).length;
  let totalEpisodesWatched = 0;
  let totalWatchTime = 0; // in minutes

  for (const seriesId in allProgress) {
    const seriesProgress = allProgress[seriesId];
    totalEpisodesWatched += seriesProgress.totalWatchedEpisodes;
    
    // Estimate watch time (average 45 minutes per episode)
    totalWatchTime += seriesProgress.totalWatchedEpisodes * 45;
  }

  return {
    seriesCount,
    totalEpisodesWatched,
    totalWatchTime,
    averageCompletion: seriesCount > 0 ? 
      Object.values(allProgress).reduce((sum, series) => sum + series.completionPercentage, 0) / seriesCount : 0
  };
};


