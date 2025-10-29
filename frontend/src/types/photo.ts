export interface Photo {
  id: string;
  filename: string;
  originalFilename?: string;
  title?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  takenAt?: string;
  createdAt?: string;
  hasLocation: boolean;
  locationAddress?: string;
  album?: {
    id: string;
    title: string;
  };
} 