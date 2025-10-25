/**
 * Mock Watch Party Service
 * For demonstration purposes without backend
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

class MockWatchPartyService {
  private currentRoom: WatchPartyRoom | null = null;
  private participants: string[] = [];
  private eventHandlers: Map<string, Function[]> = new Map();
  private connected: boolean = false;
  private mockRooms: WatchPartyRoom[] = [];

  constructor() {
    this.setupEventHandlers();
    this.generateMockRooms();
  }

  private setupEventHandlers(): void {
    this.eventHandlers.set('connected', []);
    this.eventHandlers.set('disconnected', []);
    this.eventHandlers.set('roomCreated', []);
    this.eventHandlers.set('roomJoined', []);
    this.eventHandlers.set('roomLeft', []);
    this.eventHandlers.set('participantJoined', []);
    this.eventHandlers.set('participantLeft', []);
    this.eventHandlers.set('messageReceived', []);
    this.eventHandlers.set('syncEvent', []);
    this.eventHandlers.set('error', []);
  }

  private generateMockRooms(): void {
    this.mockRooms = [
      {
        id: 'demo_room_123',
        hostId: 'demo_host',
        videoUrl: 'https://example.com/demo-video',
        videoTitle: 'Action Movie Marathon',
        currentVideoTime: 120,
        isPlaying: true,
        participantIds: ['demo_host', 'user1', 'user2'],
        maxParticipants: 8,
        isPublic: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        settings: {
          allowControl: true,
          allowChat: true,
          autoSync: true,
          syncThreshold: 2
        }
      },
      {
        id: 'demo_room_456',
        hostId: 'demo_host2',
        videoUrl: 'https://example.com/comedy-special',
        videoTitle: 'Comedy Night Special',
        currentVideoTime: 45,
        isPlaying: false,
        participantIds: ['demo_host2'],
        maxParticipants: 6,
        isPublic: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        settings: {
          allowControl: true,
          allowChat: true,
          autoSync: true,
          syncThreshold: 2
        }
      }
    ];
  }

  async connect(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.connected = true;
        this.emit('connected');
        console.log('🎬 Mock watch party connected');
        resolve();
      }, 500);
    });
  }

  async createRoom(roomData: Partial<WatchPartyRoom>): Promise<WatchPartyRoom> {
    const room: WatchPartyRoom = {
      id: this.generateRoomId(),
      hostId: this.getCurrentUserId(),
      videoUrl: roomData.videoUrl!,
      videoTitle: roomData.videoTitle || 'Watch Party',
      currentVideoTime: 0,
      isPlaying: false,
      participantIds: [this.getCurrentUserId()],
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

    this.currentRoom = room;
    this.participants = [this.getCurrentUserId()];

    // Simulate adding to mock rooms list
    this.mockRooms.push(room);

    this.emit('roomCreated', room);
    console.log('🎬 Mock room created:', room.id);

    return room;
  }

  async joinRoom(roomId: string, password?: string): Promise<WatchPartyRoom> {
    // Find room in mock data
    let room = this.mockRooms.find(r => r.id === roomId);

    if (!room) {
      // Create a mock room if not found (for demo purposes)
      room = {
        id: roomId,
        hostId: 'demo_host',
        videoUrl: 'https://example-player.com/demo-video',
        videoTitle: 'Demo Movie - Watch Party Ready',
        currentVideoTime: 0,
        isPlaying: false,
        participantIds: ['demo_host'],
        maxParticipants: 8,
        isPublic: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        settings: {
          allowControl: true,
          allowChat: true,
          autoSync: true,
          syncThreshold: 2
        }
      };
    }

    // Add current user to participants
    if (!room.participantIds.includes(this.getCurrentUserId())) {
      room.participantIds.push(this.getCurrentUserId());
    }

    this.currentRoom = room;
    this.participants = room.participantIds;

    this.emit('roomJoined', room);
    console.log('🎬 Mock room joined:', room.id);

    return room;
  }

  async leaveRoom(): Promise<void> {
    if (this.currentRoom) {
      const roomId = this.currentRoom.id;
      this.currentRoom = null;
      this.participants = [];

      this.emit('roomLeft');
      console.log('🎬 Mock room left:', roomId);
    }
  }

  async sendMessage(content: string, type: 'text' | 'emoji' = 'text'): Promise<void> {
    if (!this.currentRoom) return;

    const message: WatchPartyMessage = {
      id: this.generateId(),
      roomId: this.currentRoom.id,
      userId: this.getCurrentUserId(),
      username: this.getCurrentUsername(),
      content,
      timestamp: new Date(),
      type
    };

    // Simulate receiving the message
    setTimeout(() => {
      this.emit('messageReceived', message);
    }, 100);
  }

  async play(): Promise<void> {
    if (this.currentRoom) {
      this.currentRoom.isPlaying = true;
      this.broadcastEvent('play');
    }
  }

  async pause(): Promise<void> {
    if (this.currentRoom) {
      this.currentRoom.isPlaying = false;
      this.broadcastEvent('pause');
    }
  }

  async seek(time: number): Promise<void> {
    if (this.currentRoom) {
      this.currentRoom.currentVideoTime = time;
      this.broadcastEvent('seek', { time });
    }
  }

  async setVolume(volume: number): Promise<void> {
    if (this.currentRoom) {
      this.broadcastEvent('volume', { volume });
    }
  }

  getPublicRooms(): WatchPartyRoom[] {
    return this.mockRooms.filter(room => room.isPublic);
  }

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

  private broadcastEvent(type: string, data?: any): void {
    if (!this.currentRoom) return;

    const event: WatchPartyEvent = {
      id: this.generateId(),
      type: type as any,
      userId: this.getCurrentUserId(),
      roomId: this.currentRoom.id,
      timestamp: new Date(),
      data
    };

    // Simulate receiving the event (in real implementation, this would come from server)
    setTimeout(() => {
      this.emit('syncEvent', event);
    }, 50);
  }

  private getCurrentUserId(): string {
    let userId = localStorage.getItem('mockUserId');
    if (!userId) {
      userId = 'user_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('mockUserId', userId);
    }
    return userId;
  }

  private getCurrentUsername(): string {
    let username = localStorage.getItem('mockUsername');
    if (!username) {
      username = 'User' + Math.floor(Math.random() * 1000);
      localStorage.setItem('mockUsername', username);
    }
    return username;
  }

  private generateRoomId(): string {
    return 'room_' + Math.random().toString(36).substr(2, 9);
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  isConnected(): boolean {
    return this.connected;
  }

  destroy(): void {
    this.connected = false;
    this.currentRoom = null;
    this.participants = [];
    this.eventHandlers.clear();
    console.log('🎬 Mock watch party service destroyed');
  }
}

export const createWatchPartyService = (): MockWatchPartyService => {
  return new MockWatchPartyService();
};