/**
 * Watch Party Service
 * Real-time video synchronization for group watching experiences
 */

export interface WatchPartyRoom {
  id: string;
  hostId: string;
  videoUrl: string;
  videoTitle: string;
  currentVideoTime: number;
  isPlaying: boolean;
  participantIds: string[];
  maxParticipants: number;
  isPublic: boolean;
  password?: string;
  createdAt: Date;
  updatedAt: Date;
  settings: {
    allowControl: boolean;
    allowChat: boolean;
    autoSync: boolean;
    syncThreshold: number; // seconds
  };
}

export interface WatchPartyParticipant {
  id: string;
  userId: string;
  username: string;
  avatar?: string;
  joinedAt: Date;
  lastActiveAt: Date;
  isHost: boolean;
  hasControl: boolean;
  isOnline: boolean;
}

export interface WatchPartyMessage {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
  type: 'text' | 'system' | 'emoji';
}

export interface WatchPartyEvent {
  id: string;
  roomId: string;
  userId: string;
  type: 'play' | 'pause' | 'seek' | 'volume' | 'join' | 'leave' | 'chat';
  data: any;
  timestamp: Date;
}

class WatchPartyService {
  private ws: WebSocket | null = null;
  private currentRoom: WatchPartyRoom | null = null;
  private participants: Map<string, WatchPartyParticipant> = new Map();
  private messageHistory: WatchPartyMessage[] = [];
  private eventHandlers: Map<string, Function[]> = new Map();
  private syncInterval: NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor() {
    this.setupEventHandlers();
  }

  /**
   * Initialize WebSocket connection to watch party server
   */
  async connect(serverUrl: string = 'wss://api.monstermunchers.club/watchparty'): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(serverUrl);

        this.ws.onopen = () => {
          console.log('🎬 Watch party connected');
          this.reconnectAttempts = 0;
          this.emit('connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(JSON.parse(event.data));
        };

        this.ws.onclose = () => {
          console.log('🎬 Watch party disconnected');
          this.emit('disconnected');
          this.attemptReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('🎬 Watch party error:', error);
          reject(error);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Create a new watch party room
   */
  async createRoom(roomData: Partial<WatchPartyRoom>): Promise<WatchPartyRoom> {
    const room: WatchPartyRoom = {
      id: this.generateRoomId(),
      hostId: roomData.hostId || this.getCurrentUserId(),
      videoUrl: roomData.videoUrl!,
      videoTitle: roomData.videoTitle || 'Watch Party',
      currentVideoTime: 0,
      isPlaying: false,
      participantIds: [],
      maxParticipants: roomData.maxParticipants || 8,
      isPublic: roomData.isPublic ?? true,
      password: roomData.password,
      createdAt: new Date(),
      updatedAt: new Date(),
      settings: {
        allowControl: roomData.settings?.allowControl ?? true,
        allowChat: roomData.settings?.allowChat ?? true,
        autoSync: roomData.settings?.autoSync ?? true,
        syncThreshold: roomData.settings?.syncThreshold ?? 2
      }
    };

    const response = await this.sendRequest('createRoom', { room });
    this.currentRoom = response.room;
    this.emit('roomCreated', response.room);
    return response.room;
  }

  /**
   * Join an existing watch party room
   */
  async joinRoom(roomId: string, password?: string): Promise<WatchPartyRoom> {
    const response = await this.sendRequest('joinRoom', { roomId, password });
    this.currentRoom = response.room;
    this.participants = new Map(
      response.participants.map((p: WatchPartyParticipant) => [p.id, p])
    );
    this.messageHistory = response.messages || [];
    this.emit('roomJoined', response.room);
    return response.room;
  }

  /**
   * Leave current watch party room
   */
  async leaveRoom(): Promise<void> {
    if (!this.currentRoom) return;

    await this.sendRequest('leaveRoom', { roomId: this.currentRoom.id });
    this.emit('roomLeft', this.currentRoom);
    this.cleanup();
  }

  /**
   * Send video control event to all participants
   */
  async sendControlEvent(type: 'play' | 'pause' | 'seek' | 'volume', data?: any): Promise<void> {
    if (!this.currentRoom || !this.currentRoom.settings.allowControl) return;

    const event: WatchPartyEvent = {
      id: this.generateEventId(),
      roomId: this.currentRoom.id,
      userId: this.getCurrentUserId(),
      type,
      data,
      timestamp: new Date()
    };

    await this.sendRequest('broadcastEvent', { event });
    this.emit('controlEvent', event);
  }

  /**
   * Play video and sync with participants
   */
  async play(): Promise<void> {
    await this.sendControlEvent('play');
  }

  /**
   * Pause video and sync with participants
   */
  async pause(): Promise<void> {
    await this.sendControlEvent('pause');
  }

  /**
   * Seek to specific time and sync with participants
   */
  async seek(time: number): Promise<void> {
    await this.sendControlEvent('seek', { time });
  }

  /**
   * Change volume (local only, but broadcast for awareness)
   */
  async setVolume(volume: number): Promise<void> {
    await this.sendControlEvent('volume', { volume });
  }

  /**
   * Send chat message
   */
  async sendMessage(content: string, type: 'text' | 'emoji' = 'text'): Promise<void> {
    if (!this.currentRoom || !this.currentRoom.settings.allowChat) return;

    const message: WatchPartyMessage = {
      id: this.generateMessageId(),
      roomId: this.currentRoom.id,
      userId: this.getCurrentUserId(),
      username: this.getCurrentUsername(),
      content,
      timestamp: new Date(),
      type
    };

    await this.sendRequest('sendMessage', { message });
  }

  /**
   * Get current room information
   */
  getCurrentRoom(): WatchPartyRoom | null {
    return this.currentRoom;
  }

  /**
   * Get participants in current room
   */
  getParticipants(): WatchPartyParticipant[] {
    return Array.from(this.participants.values());
  }

  /**
   * Get message history
   */
  getMessages(): WatchPartyMessage[] {
    return this.messageHistory;
  }

  /**
   * Get connection status
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    this.eventHandlers.set('connected', []);
    this.eventHandlers.set('disconnected', []);
    this.eventHandlers.set('roomCreated', []);
    this.eventHandlers.set('roomJoined', []);
    this.eventHandlers.set('roomLeft', []);
    this.eventHandlers.set('participantJoined', []);
    this.eventHandlers.set('participantLeft', []);
    this.eventHandlers.set('messageReceived', []);
    this.eventHandlers.set('controlEvent', []);
    this.eventHandlers.set('syncRequired', []);
    this.eventHandlers.set('error', []);
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(data: any): void {
    const { type, payload } = data;

    switch (type) {
      case 'syncEvent':
        this.handleSyncEvent(payload);
        break;
      case 'participantJoined':
        this.handleParticipantJoined(payload);
        break;
      case 'participantLeft':
        this.handleParticipantLeft(payload);
        break;
      case 'messageReceived':
        this.handleMessageReceived(payload);
        break;
      case 'roomUpdated':
        this.handleRoomUpdated(payload);
        break;
      case 'error':
        this.handleError(payload);
        break;
      default:
        console.log('🎬 Unknown message type:', type);
    }
  }

  /**
   * Handle video synchronization events
   */
  private handleSyncEvent(event: WatchPartyEvent): void {
    if (!this.currentRoom) return;

    // Update room state
    if (event.type === 'play') {
      this.currentRoom.isPlaying = true;
    } else if (event.type === 'pause') {
      this.currentRoom.isPlaying = false;
    } else if (event.type === 'seek') {
      this.currentRoom.currentVideoTime = event.data.time;
    }

    // Check if local player needs to sync
    if (this.needsSync(event)) {
      this.emit('syncRequired', event);
    }

    this.emit('syncEvent', event);
  }

  /**
   * Handle participant joining
   */
  private handleParticipantJoined(participant: WatchPartyParticipant): void {
    this.participants.set(participant.id, participant);
    this.emit('participantJoined', participant);
  }

  /**
   * Handle participant leaving
   */
  private handleParticipantLeft(participantId: string): void {
    const participant = this.participants.get(participantId);
    if (participant) {
      this.participants.delete(participantId);
      this.emit('participantLeft', participant);
    }
  }

  /**
   * Handle received message
   */
  private handleMessageReceived(message: WatchPartyMessage): void {
    this.messageHistory.push(message);
    this.emit('messageReceived', message);
  }

  /**
   * Handle room updates
   */
  private handleRoomUpdated(room: WatchPartyRoom): void {
    this.currentRoom = room;
    this.emit('roomUpdated', room);
  }

  /**
   * Handle errors
   */
  private handleError(error: any): void {
    console.error('🎬 Watch party error:', error);
    this.emit('error', error);
  }

  /**
   * Check if local player needs synchronization
   */
  private needsSync(event: WatchPartyEvent): boolean {
    if (!this.currentRoom || !this.currentRoom.settings.autoSync) {
      return false;
    }

    const threshold = this.currentRoom.settings.syncThreshold;

    if (event.type === 'seek') {
      const timeDiff = Math.abs(this.currentRoom.currentVideoTime - event.data.time);
      return timeDiff > threshold;
    }

    // For play/pause events, always sync if state differs
    if (event.type === 'play' && !this.currentRoom.isPlaying) {
      return true;
    }
    if (event.type === 'pause' && this.currentRoom.isPlaying) {
      return true;
    }

    return false;
  }

  /**
   * Send request to server
   */
  private async sendRequest(type: string, data: any): Promise<any> {
    if (!this.isConnected()) {
      throw new Error('Not connected to watch party server');
    }

    return new Promise((resolve, reject) => {
      const requestId = this.generateRequestId();
      const message = { type, data, requestId };

      const timeout = setTimeout(() => {
        reject(new Error('Request timeout'));
      }, 5000);

      const oneTimeHandler = (event: MessageEvent) => {
        try {
          const response = JSON.parse(event.data);
          if (response.requestId === requestId) {
            clearTimeout(timeout);
            this.ws?.removeEventListener('message', oneTimeHandler);
            if (response.error) {
              reject(new Error(response.error));
            } else {
              resolve(response.data);
            }
          }
        } catch (error) {
          reject(error);
        }
      };

      this.ws?.addEventListener('message', oneTimeHandler);
      this.ws?.send(JSON.stringify(message));
    });
  }

  /**
   * Attempt to reconnect to server
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('🎬 Max reconnection attempts reached');
      this.emit('reconnectFailed');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff

    setTimeout(() => {
      console.log(`🎬 Reconnecting... (attempt ${this.reconnectAttempts})`);
      this.connect().catch(error => {
        console.error('🎬 Reconnection failed:', error);
      });
    }, delay);
  }

  /**
   * Cleanup resources
   */
  private cleanup(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    this.currentRoom = null;
    this.participants.clear();
    this.messageHistory = [];
  }

  /**
   * Event emitter methods
   */
  on(event: string, callback: Function): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(callback);
  }

  off(event: string, callback: Function): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(callback);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  private emit(event: string, data?: any): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  /**
   * Utility methods
   */
  private generateRoomId(): string {
    return 'room_' + Math.random().toString(36).substr(2, 9);
  }

  private generateEventId(): string {
    return 'event_' + Math.random().toString(36).substr(2, 9);
  }

  private generateMessageId(): string {
    return 'msg_' + Math.random().toString(36).substr(2, 9);
  }

  private generateRequestId(): string {
    return 'req_' + Math.random().toString(36).substr(2, 9);
  }

  private getCurrentUserId(): string {
    // This should integrate with your user authentication system
    return localStorage.getItem('userId') || 'user_' + Math.random().toString(36).substr(2, 9);
  }

  private getCurrentUsername(): string {
    // This should integrate with your user authentication system
    return localStorage.getItem('username') || 'Anonymous';
  }

  /**
   * Destroy service
   */
  destroy(): void {
    if (this.ws) {
      this.ws.close();
    }
    this.cleanup();
  }
}

// Factory function
export function createWatchPartyService(): WatchPartyService {
  return new WatchPartyService();
}

export default WatchPartyService;