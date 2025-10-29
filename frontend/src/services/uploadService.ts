// @ts-ignore
import EXIF from 'exif-js';

export interface PhotoMetadata {
  title?: string;
  description?: string;
  tags?: string[];
  takenAt?: Date;
  latitude?: number;
  longitude?: number;
  locationAddress?: string;
}

export interface ExifData {
  takenAt?: Date;
  latitude?: number;
  longitude?: number;
  cameraMake?: string;
  cameraModel?: string;
}

export interface UploadResponse {
  success: boolean;
  message?: string;
  photo?: {
    id: string;
    filename: string;
    filePath: string;
    title?: string;
    description?: string;
    takenAt?: string;
    latitude?: number;
    longitude?: number;
    locationAddress?: string;
  };
}

export const readExifData = (file: File): Promise<ExifData> => {
  return new Promise((resolve) => {
    const exifData: ExifData = {};
    
    EXIF.getData(file as any, function(this: any) {
      try {
        const allTags = EXIF.getAllTags(this);
        
        // Extract date taken
        if (allTags.DateTimeOriginal) {
          const [date, time] = allTags.DateTimeOriginal.split(' ');
          const [year, month, day] = date.split(':');
          const [hour, minute, second] = time.split(':');
          exifData.takenAt = new Date(
            parseInt(year),
            parseInt(month) - 1,
            parseInt(day),
            parseInt(hour),
            parseInt(minute),
            parseInt(second)
          );
        }

        // Extract GPS coordinates
        if (allTags.GPSLatitude && allTags.GPSLongitude) {
          const latDeg = allTags.GPSLatitude[0];
          const latMin = allTags.GPSLatitude[1];
          const latSec = allTags.GPSLatitude[2];
          const latDir = allTags.GPSLatitudeRef;

          const lonDeg = allTags.GPSLongitude[0];
          const lonMin = allTags.GPSLongitude[1];
          const lonSec = allTags.GPSLongitude[2];
          const lonDir = allTags.GPSLongitudeRef;

          let latitude = (latDeg + latMin / 60 + latSec / 3600) * (latDir === 'N' ? 1 : -1);
          let longitude = (lonDeg + lonMin / 60 + lonSec / 3600) * (lonDir === 'E' ? 1 : -1);

          exifData.latitude = parseFloat(latitude.toFixed(6));
          exifData.longitude = parseFloat(longitude.toFixed(6));
        }

        // Extract camera info
        if (allTags.Make) {
          exifData.cameraMake = allTags.Make;
        }
        if (allTags.Model) {
          exifData.cameraModel = allTags.Model;
        }

        resolve(exifData);
      } catch (error) {
        console.warn('Failed to read EXIF data:', error);
        resolve(exifData);
      }
    });
  });
};

export const uploadPhoto = async (
  file: File,
  albumId: string,
  metadata: PhotoMetadata
): Promise<UploadResponse> => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('albumId', albumId);
    formData.append('metadata', JSON.stringify({
      title: metadata.title,
      description: metadata.description,
      takenAt: metadata.takenAt?.toISOString(),
      latitude: metadata.latitude,
      longitude: metadata.longitude,
      locationAddress: metadata.locationAddress,
      tags: metadata.tags
    }));

    // 로컬 스토리지에서 토큰 가져오기
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('인증 토큰이 없습니다.');
    }

    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData,
    });

    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.message || '업로드 실패');
    }

    const result = await response.json();
    return {
      success: true,
      photo: result.photo
    };
  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : '알 수 없는 오류'
    };
  }
}; 