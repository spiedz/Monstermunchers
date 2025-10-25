/**
 * SeekStreaming Player Service
 * Advanced API integration for enhanced video player experience
 */

export interface PlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isBuffering: boolean;
  playbackRate: number;
  isFullscreen: boolean;
}

export interface PlayerEvents {
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onSeek?: (time: number) => void;
  onVolumeChange?: (volume: number) => void;
  onMute?: () => void;
  onUnmute?: () => void;
  onTimeUpdate?: (currentTime: number) => void;
  onBuffer?: () => void;
  onBufferEnd?: () => void;
  onEnd?: () => void;
}

export class SeekStreamingPlayerService {
  private iframe: HTMLIFrameElement | null = null;
  private playerOrigin: string | null = null;
  private isReady: boolean = false;
  private state: PlayerState = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    isMuted: false,
    isBuffering: false,
    playbackRate: 1,
    isFullscreen: false
  };
  private events: PlayerEvents = {};
  private messageHandler: ((event: MessageEvent) => void) | null = null;

  constructor(iframe: HTMLIFrameElement, events: PlayerEvents = {}) {
    this.iframe = iframe;
    this.events = events;
    this.playerOrigin = new URL(iframe.src).origin;
    this.setupMessageListener();
    this.getStatus(); // Initial status check
  }

  private setupMessageListener() {
    this.messageHandler = (event: MessageEvent) => {
      if (!this.iframe || event.origin !== this.playerOrigin) return;

      const data = event.data;

      // Player ready event
      if (data.playerStatus === 'Ready') {
        this.isReady = true;
        this.events.onReady?.();
        console.log('🎬 SeekStreaming player is ready');
      }

      // Play state updates
      if (data.isPlaying !== undefined) {
        const wasPlaying = this.state.isPlaying;
        this.state.isPlaying = data.isPlaying;
        if (!wasPlaying && data.isPlaying) {
          this.events.onPlay?.();
        } else if (wasPlaying && !data.isPlaying) {
          this.events.onPause?.();
        }
      }

      // Time updates
      if (data.currentTime !== undefined) {
        this.state.currentTime = data.currentTime;
        this.events.onTimeUpdate?.(data.currentTime);

        // Check for video end
        if (this.state.duration > 0 && data.currentTime >= this.state.duration - 0.5) {
          this.events.onEnd?.();
        }
      }

      // Duration updates
      if (data.duration !== undefined) {
        this.state.duration = data.duration;
      }

      // Volume updates
      if (data.volume !== undefined) {
        this.state.volume = data.volume;
        this.events.onVolumeChange?.(data.volume);
      }

      // Mute state updates
      if (data.isMuted !== undefined) {
        const wasMuted = this.state.isMuted;
        this.state.isMuted = data.isMuted;
        if (!wasMuted && data.isMuted) {
          this.events.onMute?.();
        } else if (wasMuted && !data.isMuted) {
          this.events.onUnmute?.();
        }
      }

      // Buffering state
      if (data.isBuffering !== undefined) {
        const wasBuffering = this.state.isBuffering;
        this.state.isBuffering = data.isBuffering;
        if (!wasBuffering && data.isBuffering) {
          this.events.onBuffer?.();
        } else if (wasBuffering && !data.isBuffering) {
          this.events.onBufferEnd?.();
        }
      }
    };

    window.addEventListener('message', this.messageHandler);
  }

  private sendCommand(command: string, value?: number): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.iframe || !this.isReady) {
        reject(new Error('Player not ready'));
        return;
      }

      try {
        this.iframe.contentWindow?.postMessage({
          command,
          value
        }, this.playerOrigin!);

        // For commands that return data
        if (command === 'getStatus' || command === 'getTime') {
          const timeout = setTimeout(() => {
            reject(new Error('Command timeout'));
          }, 1000);

          const oneTimeHandler = (event: MessageEvent) => {
            if (event.origin !== this.playerOrigin) return;
            if (event.data.currentTime !== undefined && command === 'getTime') {
              clearTimeout(timeout);
              window.removeEventListener('message', oneTimeHandler);
              resolve(event.data.currentTime);
            }
            if (event.data.playerStatus && command === 'getStatus') {
              clearTimeout(timeout);
              window.removeEventListener('message', oneTimeHandler);
              resolve(event.data);
            }
          };

          window.addEventListener('message', oneTimeHandler);
        } else {
          resolve(true);
        }
      } catch (error) {
        reject(error);
      }
    });
  }

  // Basic Controls
  async play(): Promise<void> {
    return this.sendCommand('play');
  }

  async pause(): Promise<void> {
    return this.sendCommand('pause');
  }

  async togglePlay(): Promise<void> {
    if (this.state.isPlaying) {
      return this.pause();
    } else {
      return this.play();
    }
  }

  // Seek Controls
  async seek(time: number): Promise<void> {
    await this.sendCommand('seek', time);
    this.events.onSeek?.(time);
  }

  async seekForward(seconds: number = 10): Promise<void> {
    const newTime = Math.min(this.state.currentTime + seconds, this.state.duration);
    return this.seek(newTime);
  }

  async seekBackward(seconds: number = 10): Promise<void> {
    const newTime = Math.max(this.state.currentTime - seconds, 0);
    return this.seek(newTime);
  }

  async seekToPercentage(percentage: number): Promise<void> {
    const time = (percentage / 100) * this.state.duration;
    return this.seek(time);
  }

  // Volume Controls
  async setVolume(volume: number): Promise<void> {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    return this.sendCommand('volume', clampedVolume);
  }

  async mute(): Promise<void> {
    return this.sendCommand('mute');
  }

  async unmute(): Promise<void> {
    return this.sendCommand('unmute');
  }

  async toggleMute(): Promise<void> {
    if (this.state.isMuted) {
      return this.unmute();
    } else {
      return this.mute();
    }
  }

  // Status and Information
  async getStatus(): Promise<PlayerState> {
    const data = await this.sendCommand('getStatus');
    return { ...this.state, ...data };
  }

  async getCurrentTime(): Promise<number> {
    const time = await this.sendCommand('getTime');
    this.state.currentTime = time;
    return time;
  }

  getState(): PlayerState {
    return { ...this.state };
  }

  isPlayerReady(): boolean {
    return this.isReady;
  }

  // Advanced Features
  async jumpToChapter(chapterTime: number): Promise<void> {
    return this.seek(chapterTime);
  }

  async setBookmark(name: string): Promise<void> {
    const bookmark = {
      name,
      time: this.state.currentTime,
      date: new Date().toISOString()
    };
    localStorage.setItem(`bookmark_${name}`, JSON.stringify(bookmark));
  }

  async loadBookmark(name: string): Promise<number | null> {
    const bookmarkData = localStorage.getItem(`bookmark_${name}`);
    if (bookmarkData) {
      const bookmark = JSON.parse(bookmarkData);
      return bookmark.time;
    }
    return null;
  }

  // Analytics Tracking
  trackWatchTime(): number {
    const startTime = localStorage.getItem('watchStartTime');
    if (startTime) {
      const elapsed = Date.now() - parseInt(startTime);
      return Math.floor(elapsed / 1000);
    }
    return 0;
  }

  startWatchSession(): void {
    localStorage.setItem('watchStartTime', Date.now().toString());
  }

  endWatchSession(): number {
    const watchTime = this.trackWatchTime();
    localStorage.removeItem('watchStartTime');
    return watchTime;
  }

  // Smart Features
  async smartResume(): Promise<boolean> {
    const lastPosition = localStorage.getItem(`lastPosition_${this.iframe?.src}`);
    if (lastPosition) {
      const position = parseFloat(lastPosition);
      if (position > 30) { // Only resume if more than 30 seconds in
        await this.seek(position);
        return true;
      }
    }
    return false;
  }

  savePosition(): void {
    if (this.state.currentTime > 30) { // Only save if more than 30 seconds in
      localStorage.setItem(`lastPosition_${this.iframe?.src}`, this.state.currentTime.toString());
    }
  }

  // Utility Methods
  formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  getPlaybackProgress(): number {
    return this.state.duration > 0 ? (this.state.currentTime / this.state.duration) * 100 : 0;
  }

  getTimeRemaining(): number {
    return Math.max(0, this.state.duration - this.state.currentTime);
  }

  // Cleanup
  destroy(): void {
    if (this.messageHandler) {
      window.removeEventListener('message', this.messageHandler);
    }
    this.savePosition();
    this.endWatchSession();
  }
}

// Factory function for easy instantiation
export function createSeekStreamingPlayer(
  iframe: HTMLIFrameElement,
  events: PlayerEvents = {}
): SeekStreamingPlayerService {
  return new SeekStreamingPlayerService(iframe, events);
}

export default SeekStreamingPlayerService;