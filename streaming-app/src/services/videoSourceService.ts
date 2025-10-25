/**
 * Video Source Service
 * Fetches video embed URLs from MonsterMunchers FileMoon uploader and external sources
 * Priority: Self-hosted FileMoon > External embeds
 */

import filemoonIntegrationService from './filemoonIntegrationService';

export interface VideoSource {
  name: string;
  url: string;
  provider: string;
  quality?: string;
  isSelfHosted?: boolean;
  file_size_mb?: number;
  video_id?: number;
}

export interface MonsterMunchersVideo {
  success: boolean;
  embed_url?: string;
  stream_url?: string;
  title?: string;
  source?: string;
  message?: string;
  quality?: string;
  file_size_mb?: number;
  video_id?: number;
}

export const videoSourceService = {
  /**
   * Get best available video source for a movie
   * Priority:
   * 1. Self-hosted FileMoon (Premium HD)
   * 2. External embed sources
   * 
   * @param tmdbId - TMDB ID of the movie
   * @returns VideoSource if available, null otherwise
   */
  async getMonsterMunchersSource(tmdbId: number | string): Promise<VideoSource | null> {
    try {
      // * PRIORITY 1: Check self-hosted FileMoon uploader
      console.log(`🔍 Checking self-hosted source for movie ${tmdbId}...`);
      const selfHosted = await filemoonIntegrationService.getMovieSource(Number(tmdbId));
      
      if (selfHosted) {
        console.log('✅ Self-hosted FileMoon source found (PREMIUM)');
        return {
          name: selfHosted.name,
          url: selfHosted.url,
          provider: selfHosted.provider,
          quality: selfHosted.quality || 'HD',
          isSelfHosted: true,
          file_size_mb: selfHosted.file_size_mb,
          video_id: selfHosted.video_id
        };
      }
      
      console.log('⚠️ No self-hosted source, checking external sources...');
      
      // * PRIORITY 2: Fall back to external embed sources
      // * (vidsrc, embedsu, etc. - these would be handled by the external embed service)
      // * For now, return null to let the external embed service handle it
      
      return null;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('Video source check failed:', error);
      }
      return null;
    }
  },

  /**
   * Get best available video source for a TV series episode
   * Priority:
   * 1. Self-hosted FileMoon (Premium HD)
   * 2. External embed sources
   * 
   * @param tmdbId - TMDB ID of the series
   * @param season - Season number
   * @param episode - Episode number
   * @returns VideoSource if available, null otherwise
   */
  async getMonsterMunchersSeriesSource(
    tmdbId: number | string,
    season: number,
    episode: number
  ): Promise<VideoSource | null> {
    try {
      // * PRIORITY 1: Check self-hosted FileMoon uploader
      console.log(`🔍 Checking self-hosted source for series ${tmdbId} S${season}E${episode}...`);
      const selfHosted = await filemoonIntegrationService.getSeriesSource(
        Number(tmdbId),
        season,
        episode
      );
      
      if (selfHosted) {
        console.log(`✅ Self-hosted FileMoon source found (PREMIUM) S${season}E${episode}`);
        return {
          name: selfHosted.name,
          url: selfHosted.url,
          provider: selfHosted.provider,
          quality: selfHosted.quality || 'HD',
          isSelfHosted: true,
          file_size_mb: selfHosted.file_size_mb,
          video_id: selfHosted.video_id
        };
      }
      
      console.log('⚠️ No self-hosted source, checking external sources...');
      
      // * PRIORITY 2: Fall back to external embed sources
      return null;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('Series source check failed:', error);
      }
      return null;
    }
  },

  /**
   * Check if a video is self-hosted
   */
  async isVideoSelfHosted(
    tmdbId: number | string,
    type: 'movie' | 'series',
    season?: number,
    episode?: number
  ): Promise<boolean> {
    try {
      if (type === 'movie') {
        const source = await this.getMonsterMunchersSource(tmdbId);
        return source?.isSelfHosted === true;
      } else {
        const source = await this.getMonsterMunchersSeriesSource(
          tmdbId,
          season!,
          episode!
        );
        return source?.isSelfHosted === true;
      }
    } catch {
      return false;
    }
  },

  /**
   * Get all available sources (self-hosted + external)
   * Useful for showing multiple source options to users
   */
  async getAllSources(
    tmdbId: number | string,
    type: 'movie' | 'series',
    season?: number,
    episode?: number
  ): Promise<VideoSource[]> {
    const sources: VideoSource[] = [];
    
    try {
      // * Get self-hosted source
      if (type === 'movie') {
        const selfHosted = await this.getMonsterMunchersSource(tmdbId);
        if (selfHosted) sources.push(selfHosted);
      } else if (season !== undefined && episode !== undefined) {
        const selfHosted = await this.getMonsterMunchersSeriesSource(tmdbId, season, episode);
        if (selfHosted) sources.push(selfHosted);
      }
      
      // * External sources would be added here by other services
      
      return sources;
    } catch (error) {
      console.error('Failed to get all sources:', error);
      return sources;
    }
  }
};



