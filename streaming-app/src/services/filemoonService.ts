/**
 * FileMoon Service
 * Checks for self-hosted videos on FileMoon uploader service
 */

const FILEMOON_API = process.env.REACT_APP_FILEMOON_API || 'http://localhost:3001/api';

export interface FileMoonVideo {
  id: number;
  title: string;
  tmdb_id: number;
  type: 'movie' | 'series';
  season?: number;
  episode?: number;
  filemoon_embed_url: string;
  filemoon_stream_url: string;
  filemoon_id: string;
  completed_at: string;
}

/**
 * Check if a video is available on FileMoon
 */
export async function checkFileMoonVideo(
  tmdbId: number,
  type: 'movie' | 'series',
  season?: number,
  episode?: number
): Promise<FileMoonVideo | null> {
  try {
    const params = new URLSearchParams({
      tmdb_id: tmdbId.toString(),
      type: type
    });
    
    if (season) params.append('season', season.toString());
    if (episode) params.append('episode', episode.toString());
    
    const response = await fetch(`${FILEMOON_API}/completed?${params}`);
    
    if (!response.ok) {
      return null;
    }
    
    const videos = await response.json();
    return videos.length > 0 ? videos[0] : null;
  } catch (error) {
    console.error('FileMoon check failed:', error);
    return null;
  }
}

/**
 * Get all completed videos
 */
export async function getAllCompletedVideos(): Promise<FileMoonVideo[]> {
  try {
    const response = await fetch(`${FILEMOON_API}/completed`);
    
    if (!response.ok) {
      return [];
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to get completed videos:', error);
    return [];
  }
}

/**
 * Request a video to be uploaded
 * (Requires authentication)
 */
export async function requestVideoUpload(
  title: string,
  tmdbId: number,
  type: 'movie' | 'series',
  season?: number,
  episode?: number,
  apiKey?: string
): Promise<{ success: boolean; videoId?: number; error?: string }> {
  try {
    const body = {
      title,
      tmdb_id: tmdbId,
      type,
      season,
      episode
    };
    
    const response = await fetch(`${FILEMOON_API}/jackett/auto-add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey || ''
      },
      body: JSON.stringify(body)
    });
    
    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error };
    }
    
    const result = await response.json();
    return { success: true, videoId: result.videoId };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

export const filemoonService = {
  checkFileMoonVideo,
  getAllCompletedVideos,
  requestVideoUpload
};





