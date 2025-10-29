import Dexie, { Table } from 'dexie';

export interface User {
  id?: number;
  email: string;
  username: string;
  fullName?: string;
  profileImageUrl?: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  serverId?: number;
  synced: boolean;
}

export interface Album {
  id?: number;
  title: string;
  description?: string;
  isPublic: boolean;
  coverPhotoUrl?: string;
  userId: number;
  createdAt: Date;
  updatedAt: Date;
  serverId?: number;
  synced: boolean;
}

export interface Photo {
  id?: number;
  filename: string;
  originalFilename: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  width?: number;
  height?: number;
  
  // EXIF metadata
  takenAt?: Date;
  cameraMake?: string;
  cameraModel?: string;
  lensInfo?: string;
  isoSpeed?: number;
  aperture?: number;
  shutterSpeed?: string;
  focalLength?: number;
  
  // Location data
  latitude?: number;
  longitude?: number;
  altitude?: number;
  locationAddress?: string;
  
  // User content
  title?: string;
  description?: string;
  tags?: string[];
  
  albumId: number;
  userId: number;
  createdAt: Date;
  updatedAt: Date;
  serverId?: number;
  synced: boolean;
}

export interface Comment {
  id?: number;
  content: string;
  photoId: number;
  userId: number;
  createdAt: Date;
  updatedAt: Date;
  serverId?: number;
  synced: boolean;
}

export interface SyncQueue {
  id?: number;
  entityType: 'photo' | 'album' | 'comment';
  entityId: number;
  action: 'create' | 'update' | 'delete';
  data?: any;
  createdAt: Date;
  retryCount: number;
}

export class PhotoDiaryDatabase extends Dexie {
  users!: Table<User>;
  albums!: Table<Album>;
  photos!: Table<Photo>;
  comments!: Table<Comment>;
  syncQueue!: Table<SyncQueue>;

  constructor() {
    super('PhotoDiaryDatabase');
    
    this.version(1).stores({
      users: '++id, email, username, serverId, synced',
      albums: '++id, title, userId, isPublic, createdAt, serverId, synced',
      photos: '++id, filename, albumId, userId, takenAt, latitude, longitude, createdAt, serverId, synced',
      comments: '++id, photoId, userId, createdAt, serverId, synced',
      syncQueue: '++id, entityType, entityId, action, createdAt'
    });
  }
}

export const db = new PhotoDiaryDatabase(); 