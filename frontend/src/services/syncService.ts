import { db, SyncQueue } from '../db/database';
import { apolloClient } from '../apollo/client';
import { gql } from '@apollo/client';

export class SyncService {
  private isOnline = navigator.onLine;
  private syncInProgress = false;

  constructor() {
    this.setupOnlineListener();
  }

  private setupOnlineListener() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.syncPendingChanges();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  async addToSyncQueue(entityType: 'photo' | 'album' | 'comment', entityId: number, action: 'create' | 'update' | 'delete', data?: any) {
    await db.syncQueue.add({
      entityType,
      entityId,
      action,
      data,
      createdAt: new Date(),
      retryCount: 0
    });

    if (this.isOnline) {
      this.syncPendingChanges();
    }
  }

  async syncPendingChanges() {
    if (this.syncInProgress || !this.isOnline) return;

    this.syncInProgress = true;
    
    try {
      const pendingItems = await db.syncQueue.orderBy('createdAt').toArray();
      
      for (const item of pendingItems) {
        try {
          await this.syncItem(item);
          await db.syncQueue.delete(item.id!);
        } catch (error) {
          console.error('Sync failed for item:', item, error);
          
          // Increment retry count
          await db.syncQueue.update(item.id!, {
            retryCount: item.retryCount + 1
          });
          
          // Remove from queue if retry count exceeds limit
          if (item.retryCount >= 3) {
            await db.syncQueue.delete(item.id!);
          }
        }
      }
    } finally {
      this.syncInProgress = false;
    }
  }

  private async syncItem(item: SyncQueue) {
    switch (item.entityType) {
      case 'photo':
        await this.syncPhoto(item);
        break;
      case 'album':
        await this.syncAlbum(item);
        break;
      case 'comment':
        await this.syncComment(item);
        break;
    }
  }

  private async syncPhoto(item: SyncQueue) {
    const photo = await db.photos.get(item.entityId);
    if (!photo) return;

    if (item.action === 'create') {
      const mutation = gql`
        mutation UploadPhoto($file: Upload!, $albumId: ID!) {
          uploadPhoto(file: $file, albumId: $albumId) {
            photo {
              id
              filename
              originalFilename
              filePath
              fileSize
              mimeType
              width
              height
              takenAt
              cameraMake
              cameraModel
              lensInfo
              isoSpeed
              aperture
              shutterSpeed
              focalLength
              latitude
              longitude
              altitude
              locationAddress
              title
              description
              tags
              createdAt
              updatedAt
            }
            success
            message
          }
        }
      `;

      // Convert file path to File object (this would need to be implemented based on your file storage)
      const file = await this.getFileFromPath(photo.filePath);
      
      const result = await apolloClient.mutate({
        mutation,
        variables: {
          file,
          albumId: photo.albumId
        }
      });

      if (result.data?.uploadPhoto?.success) {
        const serverPhoto = result.data.uploadPhoto.photo;
        await db.photos.update(item.entityId, {
          serverId: parseInt(serverPhoto.id),
          synced: true
        });
      }
    } else if (item.action === 'update') {
      const mutation = gql`
        mutation UpdatePhoto($id: ID!, $input: UpdatePhotoInput!) {
          updatePhoto(id: $id, input: $input) {
            id
            title
            description
            tags
            updatedAt
          }
        }
      `;

      await apolloClient.mutate({
        mutation,
        variables: {
          id: photo.serverId,
          input: {
            title: photo.title,
            description: photo.description,
            tags: photo.tags
          }
        }
      });

      await db.photos.update(item.entityId, { synced: true });
    } else if (item.action === 'delete') {
      const mutation = gql`
        mutation DeletePhoto($id: ID!) {
          deletePhoto(id: $id)
        }
      `;

      await apolloClient.mutate({
        mutation,
        variables: {
          id: photo.serverId
        }
      });
    }
  }

  private async syncAlbum(item: SyncQueue) {
    const album = await db.albums.get(item.entityId);
    if (!album) return;

    if (item.action === 'create') {
      const mutation = gql`
        mutation CreateAlbum($input: CreateAlbumInput!) {
          createAlbum(input: $input) {
            id
            title
            description
            isPublic
            createdAt
            updatedAt
          }
        }
      `;

      const result = await apolloClient.mutate({
        mutation,
        variables: {
          input: {
            title: album.title,
            description: album.description,
            isPublic: album.isPublic
          }
        }
      });

      if (result.data?.createAlbum) {
        const serverAlbum = result.data.createAlbum;
        await db.albums.update(item.entityId, {
          serverId: parseInt(serverAlbum.id),
          synced: true
        });
      }
    } else if (item.action === 'update') {
      const mutation = gql`
        mutation UpdateAlbum($id: ID!, $input: UpdateAlbumInput!) {
          updateAlbum(id: $id, input: $input) {
            id
            title
            description
            isPublic
            updatedAt
          }
        }
      `;

      await apolloClient.mutate({
        mutation,
        variables: {
          id: album.serverId,
          input: {
            title: album.title,
            description: album.description,
            isPublic: album.isPublic
          }
        }
      });

      await db.albums.update(item.entityId, { synced: true });
    } else if (item.action === 'delete') {
      const mutation = gql`
        mutation DeleteAlbum($id: ID!) {
          deleteAlbum(id: $id)
        }
      `;

      await apolloClient.mutate({
        mutation,
        variables: {
          id: album.serverId
        }
      });
    }
  }

  private async syncComment(item: SyncQueue) {
    const comment = await db.comments.get(item.entityId);
    if (!comment) return;

    if (item.action === 'create') {
      const mutation = gql`
        mutation AddComment($photoId: ID!, $content: String!) {
          addComment(photoId: $photoId, content: $content) {
            id
            content
            createdAt
            updatedAt
          }
        }
      `;

      const photo = await db.photos.get(comment.photoId);
      if (!photo?.serverId) return;

      const result = await apolloClient.mutate({
        mutation,
        variables: {
          photoId: photo.serverId,
          content: comment.content
        }
      });

      if (result.data?.addComment) {
        const serverComment = result.data.addComment;
        await db.comments.update(item.entityId, {
          serverId: parseInt(serverComment.id),
          synced: true
        });
      }
    } else if (item.action === 'update') {
      const mutation = gql`
        mutation UpdateComment($id: ID!, $content: String!) {
          updateComment(id: $id, content: $content) {
            id
            content
            updatedAt
          }
        }
      `;

      await apolloClient.mutate({
        mutation,
        variables: {
          id: comment.serverId,
          content: comment.content
        }
      });

      await db.comments.update(item.entityId, { synced: true });
    } else if (item.action === 'delete') {
      const mutation = gql`
        mutation DeleteComment($id: ID!) {
          deleteComment(id: $id)
        }
      `;

      await apolloClient.mutate({
        mutation,
        variables: {
          id: comment.serverId
        }
      });
    }
  }

  private async getFileFromPath(filePath: string): Promise<File> {
    // This would need to be implemented based on how you store files locally
    // For now, this is a placeholder
    throw new Error('getFileFromPath not implemented');
  }
}

export const syncService = new SyncService(); 