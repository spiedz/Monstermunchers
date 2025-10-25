/**
 * Real Watch Party Service
 * Connects to Node.js WebSocket backend for real-time synchronization
 */

import io from 'socket.io-client';

type Socket = any; // Use any type for Socket to avoid import issues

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
    syncThreshold: number;
  };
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
  type: 'play' | 'pause' | 'seek' | 'volume';
  userId: string;
  roomId: string;
  timestamp: Date;
  data?: any;
}

export interface WatchPartyParticipant {
  userId: string;
  username: string;
  joinedAt: Date;
  isHost: boolean;
}

class RealWatchPartyService {
  private socket: Socket | null = null;
  private currentRoom: WatchPartyRoom | null = null;
  private participants: WatchPartyParticipant[] = [];
  private messages: WatchPartyMessage[] = [];
  private eventHandlers: Map<string, Function[]> = new Map();
  private connected: boolean = false;
  private userId: string;
  private username: string;
  private serverUrl: string;

  constructor(serverUrl: string = 'ws://localhost:3004') {
    this.serverUrl = serverUrl;
    this.userId = this.getUserId();
    this.username = this.getUsername();
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.eventHandlers.set('connected', []);
    this.eventHandlers.set('disconnected', []);
    this.eventHandlers.set('roomCreated', []);
    this.eventHandlers.set('roomJoined', []);
    this.eventHandlers.set('roomLeft', []);
    this.eventHandlers.set('participantJoined', []);
    this.eventHandlers.set('participantLeft', []);
    this.eventHandlers.set('hostChanged', []);
    this.eventHandlers.set('messageReceived', []);
    this.eventHandlers.set('play', []);
    this.eventHandlers.set('pause', []);
    this.eventHandlers.set('seek', []);
    this.eventHandlers.set('volume', []);
    this.eventHandlers.set('publicRooms', []);
    this.eventHandlers.set('error', []);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log('🎬 Connecting to watch party server...');

        this.socket = io(this.serverUrl, {
          transports: ['websocket', 'polling'],
          timeout: 10000,
          query: {
            userId: this.userId,
            username: this.username
          }
        });

        this.socket.on('connect', () => {
          console.log('🎬 Connected to watch party server');
          this.connected = true;
          this.emit('connected');
          resolve();
        });

        this.socket.on('disconnect', () => {
          console.log('🎬 Disconnected from watch party server');
          this.connected = false;
          this.emit('disconnected');
        });

        this.socket.on('connect_error', (error: any) => {
          console.error('❌ Failed to connect to watch party server:', error);
          reject(error);
        });

        // Set up event listeners
        this.setupSocketListeners();

      } catch (error) {
        reject(error);
      }
    });
  }

  private setupSocketListeners(): void {
    if (!this.socket) return;

    // Room events
    this.socket.on('roomCreated', (room: any) => {
      this.currentRoom = room;
      this.emit('roomCreated', room);
    });

    this.socket.on('roomJoined', (data: any) => {
      this.currentRoom = data;
      this.messages = data.messages || [];
      this.updateParticipants(data.participantIds || []);
      this.emit('roomJoined', data);
    });

    this.socket.on('participantJoined', (data: any) => {
      this.addParticipant(data.userId, data.username, false);
      this.emit('participantJoined', data);
    });

    this.socket.on('participantLeft', (data: any) => {
      this.removeParticipant(data.userId);
      this.emit('participantLeft', data);
    });

    this.socket.on('hostChanged', (data: any) => {
      if (this.currentRoom) {
        this.currentRoom.hostId = data.newHostId;
        this.updateParticipantRoles();
      }
      this.emit('hostChanged', data);
    });

    // Video control events
    this.socket.on('play', (data: any) => {
      if (this.currentRoom) {
        this.currentRoom.isPlaying = true;
      }
      this.emit('play', data);
    });

    this.socket.on('pause', (data: any) => {
      if (this.currentRoom) {
        this.currentRoom.isPlaying = false;
      }
      this.emit('pause', data);
    });

    this.socket.on('seek', (data: any) => {
      if (this.currentRoom) {
        this.currentRoom.currentVideoTime = data.time;
      }
      this.emit('seek', data);
    });

    this.socket.on('volume', (data: any) => {
      this.emit('volume', data);
    });

    // Chat events
    this.socket.on('messageReceived', (message: any) => {
      this.messages.push(message);
      this.emit('messageReceived', message);
    });

    // Public rooms
    this.socket.on('publicRooms', (rooms: any) => {
      this.emit('publicRooms', rooms);
    });

    // Error handling
    this.socket.on('error', (error: any) => {
      console.error('Watch party error:', error);
      this.emit('error', error);
    });
  }

  async createRoom(roomData: Partial<WatchPartyRoom>): Promise<WatchPartyRoom> {
    if (!this.socket || !this.connected) {
      throw new Error('Not connected to watch party server');
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Create room timeout'));
      }, 10000);

      const handleRoomCreated = (room: WatchPartyRoom) => {
        clearTimeout(timeout);
        this.off('roomCreated', handleRoomCreated);
        this.off('error', handleError);
        resolve(room);
      };

      const handleError = (error: any) => {
        clearTimeout(timeout);
        this.off('roomCreated', handleRoomCreated);
        this.off('error', handleError);
        reject(error);
      };

      this.on('roomCreated', handleRoomCreated);
      this.on('error', handleError);

      this.socket!.emit('createRoom', {
        ...roomData,
        userId: this.userId
      });
    });
  }

  async joinRoom(roomId: string, password?: string): Promise<WatchPartyRoom> {
    if (!this.socket || !this.connected) {
      throw new Error('Not connected to watch party server');
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Join room timeout'));
      }, 10000);

      const handleRoomJoined = (room: WatchPartyRoom) => {
        clearTimeout(timeout);
        this.off('roomJoined', handleRoomJoined);
        this.off('error', handleError);
        resolve(room);
      };

      const handleError = (error: any) => {
        clearTimeout(timeout);
        this.off('roomJoined', handleRoomJoined);
        this.off('error', handleError);
        reject(error);
      };

      this.on('roomJoined', handleRoomJoined);
      this.on('error', handleError);

      this.socket!.emit('joinRoom', { roomId, password });
    });
  }

  async leaveRoom(): Promise<void> {
    if (!this.socket || !this.currentRoom) return;

    this.socket.emit('leaveRoom');

    this.currentRoom = null;
    this.participants = [];
    this.messages = [];

    this.emit('roomLeft');
  }

  async sendMessage(content: string, type: 'text' | 'emoji' = 'text'): Promise<void> {
    if (!this.socket || !this.currentRoom) {
      throw new Error('Not in a room');
    }

    this.socket.emit('sendMessage', {
      roomId: this.currentRoom.id,
      content,
      type
    });
  }

  async play(): Promise<void> {
    if (!this.socket || !this.currentRoom) {
      throw new Error('Not in a room');
    }

    this.socket.emit('play', { roomId: this.currentRoom.id });
  }

  async pause(): Promise<void> {
    if (!this.socket || !this.currentRoom) {
      throw new Error('Not in a room');
    }

    this.socket.emit('pause', { roomId: this.currentRoom.id });
  }

  async seek(time: number): Promise<void> {
    if (!this.socket || !this.currentRoom) {
      throw new Error('Not in a room');
    }

    this.socket.emit('seek', { roomId: this.currentRoom.id, time });
  }

  async setVolume(volume: number): Promise<void> {
    if (!this.socket || !this.currentRoom) {
      throw new Error('Not in a room');
    }

    this.socket.emit('volume', { roomId: this.currentRoom.id, volume });
  }

  async getPublicRooms(): Promise<WatchPartyRoom[]> {
    if (!this.socket || !this.connected) {
      throw new Error('Not connected to watch party server');
    }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve([]);
      }, 5000);

      const handlePublicRooms = (rooms: WatchPartyRoom[]) => {
        clearTimeout(timeout);
        this.off('publicRooms', handlePublicRooms);
        resolve(rooms);
      };

      this.on('publicRooms', handlePublicRooms);

      this.socket!.emit('getPublicRooms');
    });
  }

  // Event handling
  on(event: string, callback: Function): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(callback);
  }

  off(event: string, callback?: Function): void {
    if (callback) {
      const handlers = this.eventHandlers.get(event);
      if (handlers) {
        const index = handlers.indexOf(callback);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    } else {
      this.eventHandlers.set(event, []);
    }
  }

  private emit(event: string, data?: any): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error('Error in event handler:', error);
        }
      });
    }
  }

  // Utility methods
  private addParticipant(userId: string, username: string, isHost: boolean): void {
    if (!this.participants.find(p => p.userId === userId)) {
      this.participants.push({
        userId,
        username,
        joinedAt: new Date(),
        isHost
      });
    }
  }

  private removeParticipant(userId: string): void {
    this.participants = this.participants.filter(p => p.userId !== userId);
  }

  private updateParticipants(participantIds: string[]): void {
    this.participants = participantIds.map(id => ({
      userId: id,
      username: id === this.userId ? this.username : `User${id.slice(-4)}`,
      joinedAt: new Date(),
      isHost: this.currentRoom?.hostId === id
    }));
  }

  private updateParticipantRoles(): void {
    this.participants = this.participants.map(p => ({
      ...p,
      isHost: this.currentRoom?.hostId === p.userId
    }));
  }

  private getUserId(): string {
    let userId = localStorage.getItem('watchPartyUserId');
    if (!userId) {
      userId = 'user_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('watchPartyUserId', userId);
    }
    return userId;
  }

  private getUsername(): string {
    let username = localStorage.getItem('watchPartyUsername');
    if (!username) {
      username = 'User' + Math.floor(Math.random() * 1000);
      localStorage.setItem('watchPartyUsername', username);
    }
    return username;
  }

  // Getters
  isConnected(): boolean {
    return this.connected;
  }

  getCurrentRoom(): WatchPartyRoom | null {
    return this.currentRoom;
  }

  getParticipants(): WatchPartyParticipant[] {
    return this.participants;
  }

  getMessages(): WatchPartyMessage[] {
    return this.messages;
  }

  isHost(): boolean {
    return this.currentRoom?.hostId === this.userId;
  }

  hasControl(): boolean {
    if (!this.currentRoom) return false;
    return this.currentRoom.settings.allowControl || this.isHost();
  }

  destroy(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.connected = false;
    this.currentRoom = null;
    this.participants = [];
    this.messages = [];
    this.eventHandlers.clear();

    console.log('🎬 Watch party service destroyed');
  }
}

export const createWatchPartyService = (serverUrl?: string): RealWatchPartyService => {
  return new RealWatchPartyService(serverUrl);
};