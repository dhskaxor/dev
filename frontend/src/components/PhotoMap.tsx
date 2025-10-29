import React, { useState } from 'react';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { config } from '../config';
import './PhotoMap.css';

interface Location {
  lat: number;
  lng: number;
  title?: string;
}

interface PhotoMapProps {
  locations: Location[];
  center?: Location;
  zoom?: number;
  height?: string;
  width?: string;
}

const defaultCenter = { lat: 37.5665, lng: 126.9780 }; // Seoul

export const PhotoMap: React.FC<PhotoMapProps> = ({
  locations,
  center = defaultCenter,
  zoom = 10,
  height = '400px',
  width = '100%'
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const mapStyles = {
    height,
    width
  };

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = (error: Error) => {
    console.error('Error loading Google Maps:', error);
    setLoadError('Google Maps를 로드하는 중 오류가 발생했습니다.');
    setIsLoading(false);
  };

  if (loadError) {
    return (
      <div className="photo-map-error">
        <h3>지도 로드 오류</h3>
        <p>{loadError}</p>
      </div>
    );
  }

  return (
    <div className="photo-map-container">
      <LoadScript 
        googleMapsApiKey={config.googleMapsApiKey}
        onLoad={handleLoad}
        onError={handleError}
      >
        <GoogleMap
          mapContainerStyle={mapStyles}
          zoom={zoom}
          center={center}
          options={{
            zoomControl: true,
            streetViewControl: true,
            mapTypeControl: true,
            fullscreenControl: true,
            // 모바일 터치 제스처 활성화
            gestureHandling: 'greedy',
            draggable: true,
            scrollwheel: true,
            disableDoubleClickZoom: false,
            // 터치 이벤트 최적화
            isFractionalZoomEnabled: true,
            // 모바일 성능 최적화
            maxZoom: 20,
            minZoom: 3,
          }}
        >
          {locations.map((location, index) => (
            <Marker
              key={index}
              position={{ lat: location.lat, lng: location.lng }}
              title={location.title}
            />
          ))}
        </GoogleMap>
      </LoadScript>
      {isLoading && (
        <div className="photo-map-loading">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>지도를 로딩 중...</p>
          </div>
        </div>
      )}
    </div>
  );
}; 