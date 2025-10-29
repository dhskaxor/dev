import React, { useState, useCallback, useEffect } from 'react';
import { Box, Typography, TextField, Button, CircularProgress, Alert } from '@mui/material';
import { GoogleMap, Marker } from '@react-google-maps/api';
import SearchIcon from '@mui/icons-material/Search';
import { useGoogleMaps } from '../hooks/useGoogleMaps';

const containerStyle = {
  width: '100%',
  height: '400px',
  cursor: 'grab'
};

const defaultCenter = {
  lat: 37.5665,
  lng: 126.9780
};

interface LocationPickerProps {
  onLocationSelect: (location: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number; address: string };
  disabled?: boolean;
}

const LocationPicker: React.FC<LocationPickerProps> = ({ onLocationSelect, initialLocation, disabled }) => {
  const [center, setCenter] = useState(initialLocation ? { lat: initialLocation.lat, lng: initialLocation.lng } : defaultCenter);
  const [markerPosition, setMarkerPosition] = useState(initialLocation ? { lat: initialLocation.lat, lng: initialLocation.lng } : null);
  const [searchAddress, setSearchAddress] = useState(initialLocation?.address || '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [geocodingTimeout, setGeocodingTimeout] = useState<NodeJS.Timeout | null>(null);
  
  // Google Maps API 훅 사용
  const { isLoaded, loadError, scriptLoaded, mapLoaded, setMapLoaded, setScriptLoaded } = useGoogleMaps();
  
    // 초기 상태 로깅 및 초기화
  useEffect(() => {
    console.log('LocationPicker mounted with states:', {
      scriptLoaded,
      mapLoaded,
      loading,
      error
    });
    
    // 컴포넌트 마운트 시 로딩 상태 초기화
    setLoading(false);
    setError(null);
  }, []);

  // 초기 위치가 변경될 때 상태 업데이트
  useEffect(() => {
    console.log('LocationPicker initialLocation changed:', initialLocation);
    if (initialLocation) {
      setCenter({ lat: initialLocation.lat, lng: initialLocation.lng });
      setMarkerPosition({ lat: initialLocation.lat, lng: initialLocation.lng });
      setSearchAddress(initialLocation.address || '');
      setError(null);
    } else {
      setMarkerPosition(null);
      setSearchAddress('');
    }
  }, [initialLocation]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      setMapLoaded(false);
      setScriptLoaded(false);
      setLoading(false);
      if (geocodingTimeout) {
        clearTimeout(geocodingTimeout);
      }
    };
  }, [geocodingTimeout, setMapLoaded, setScriptLoaded]);

  // 로딩 상태 변화 추적
  useEffect(() => {
    console.log('Loading state changed:', {
      scriptLoaded,
      mapLoaded,
      loading,
      error
    });
  }, [scriptLoaded, mapLoaded, loading, error]);



  const handleMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (disabled || !e.latLng) return;

    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    
    console.log('Map clicked at:', { lat, lng });
    
    setMarkerPosition({ lat, lng });
    setLoading(true);
    setError(null);
    
    // Clear previous timeout
    if (geocodingTimeout) {
      clearTimeout(geocodingTimeout);
      setGeocodingTimeout(null);
    }
    
    // Check if Google Maps API is available
    if (typeof google === 'undefined' || !google.maps || !google.maps.Geocoder) {
      console.error('Google Maps API is not available');
      setLoading(false);
      setError('Google Maps API를 사용할 수 없습니다.');
      return;
    }
    
    // Reverse geocoding to get address
    const geocoder = new google.maps.Geocoder();
    const timeout = setTimeout(() => {
      console.log('Geocoding timeout for map click');
      setLoading(false);
      setError('주소 조회 시간이 초과되었습니다.');
      setGeocodingTimeout(null);
    }, 5000); // 5초 타임아웃으로 단축
    
    setGeocodingTimeout(timeout);
    
    try {
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        console.log('Geocoding result:', { status, resultsCount: results?.length });
        
        clearTimeout(timeout);
        setGeocodingTimeout(null);
        setLoading(false);
        
        if (status === 'OK' && results?.[0]) {
          const address = results[0].formatted_address;
          console.log('Address found:', address);
          setSearchAddress(address);
          onLocationSelect({ lat, lng, address });
          setError(null);
        } else {
          console.log('Geocoding failed:', status);
          setError('주소를 찾을 수 없습니다.');
        }
      });
    } catch (error) {
      console.error('Geocoding error:', error);
      clearTimeout(timeout);
      setGeocodingTimeout(null);
      setLoading(false);
      setError('주소 조회 중 오류가 발생했습니다.');
    }
  }, [disabled, onLocationSelect, geocodingTimeout]);

  const handleMarkerDragEnd = useCallback((e: google.maps.MapMouseEvent) => {
    if (disabled || !e.latLng) return;

    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    
    console.log('Marker dragged to:', { lat, lng });
    
    setMarkerPosition({ lat, lng });
    setLoading(true);
    setError(null);
    
    // Clear previous timeout
    if (geocodingTimeout) {
      clearTimeout(geocodingTimeout);
      setGeocodingTimeout(null);
    }
    
    // Reverse geocoding to get address
    const geocoder = new google.maps.Geocoder();
    const timeout = setTimeout(() => {
      console.log('Geocoding timeout for marker drag');
      setLoading(false);
      setError('주소 조회 시간이 초과되었습니다.');
      setGeocodingTimeout(null);
    }, 5000); // 5초 타임아웃으로 단축
    
    setGeocodingTimeout(timeout);
    
    try {
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        console.log('Geocoding result for drag:', { status, resultsCount: results?.length });
        
        clearTimeout(timeout);
        setGeocodingTimeout(null);
        setLoading(false);
        
        if (status === 'OK' && results?.[0]) {
          const address = results[0].formatted_address;
          console.log('Address found for drag:', address);
          setSearchAddress(address);
          onLocationSelect({ lat, lng, address });
          setError(null);
        } else {
          console.log('Geocoding failed for drag:', status);
          setError('주소를 찾을 수 없습니다.');
        }
      });
    } catch (error) {
      console.error('Geocoding error for drag:', error);
      clearTimeout(timeout);
      setGeocodingTimeout(null);
      setLoading(false);
      setError('주소 조회 중 오류가 발생했습니다.');
    }
  }, [disabled, onLocationSelect, geocodingTimeout]);

  const handleSearch = useCallback(() => {
    if (!searchAddress.trim() || disabled) return;

    console.log('Searching for address:', searchAddress);
    
    setLoading(true);
    setError(null);
    
    // Clear previous timeout
    if (geocodingTimeout) {
      clearTimeout(geocodingTimeout);
      setGeocodingTimeout(null);
    }

    const geocoder = new google.maps.Geocoder();
    const timeout = setTimeout(() => {
      console.log('Geocoding timeout for search');
      setLoading(false);
      setError('주소 조회 시간이 초과되었습니다.');
      setGeocodingTimeout(null);
    }, 5000); // 5초 타임아웃으로 단축
    
    setGeocodingTimeout(timeout);
    
    try {
      geocoder.geocode({ address: searchAddress }, (results, status) => {
        console.log('Search geocoding result:', { status, resultsCount: results?.length });
        
        clearTimeout(timeout);
        setGeocodingTimeout(null);
        setLoading(false);
        
        if (status === 'OK' && results?.[0]?.geometry?.location) {
          const lat = results[0].geometry.location.lat();
          const lng = results[0].geometry.location.lng();
          const address = results[0].formatted_address;
          
          console.log('Search address found:', { lat, lng, address });
          
          setCenter({ lat, lng });
          setMarkerPosition({ lat, lng });
          setSearchAddress(address);
          onLocationSelect({ lat, lng, address });
        } else {
          console.log('Search geocoding failed:', status);
          setError('주소를 찾을 수 없습니다.');
        }
      });
    } catch (error) {
      console.error('Search geocoding error:', error);
      clearTimeout(timeout);
      setGeocodingTimeout(null);
      setLoading(false);
      setError('주소 조회 중 오류가 발생했습니다.');
    }
  }, [disabled, onLocationSelect, geocodingTimeout, searchAddress]);

  const handleMapLoad = useCallback(() => {
    console.log('Map load callback triggered');
    setMapLoaded(true);
    setLoading(false);
    setError(null);
    console.log('Map loaded successfully - states updated:', {
      mapLoaded: true,
      loading: false
    });
  }, [setMapLoaded]);

  const handleMapUnmount = useCallback(() => {
    console.log('Map unmounted');
    setMapLoaded(false);
    setLoading(false);
    if (geocodingTimeout) {
      clearTimeout(geocodingTimeout);
      setGeocodingTimeout(null);
    }
  }, [geocodingTimeout, setMapLoaded]);

  // API 키 확인
  const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
  const isApiKeyValid = apiKey && apiKey !== 'your_google_maps_api_key_here';
  
  // 로드 에러가 있으면 표시
  useEffect(() => {
    if (loadError) {
      setError(loadError.message);
    }
  }, [loadError]);

  return (
    <Box sx={{ width: '100%', mt: 2 }}>
      {!isApiKeyValid && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Google Maps API 키가 설정되지 않았습니다. .env 파일에 REACT_APP_GOOGLE_MAPS_API_KEY를 설정해주세요.
        </Alert>
      )}
      
      <Box sx={{ mb: 2, display: 'flex', gap: 1 }}>
                 <TextField
           fullWidth
           label="주소 검색"
           value={searchAddress}
           onChange={(e) => setSearchAddress(e.target.value)}
           onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
           error={!!error}
           helperText={error}
           disabled={!scriptLoaded || disabled || !isApiKeyValid}
         />
         <Button
           variant="contained"
           onClick={handleSearch}
           disabled={!scriptLoaded || loading || disabled || !isApiKeyValid}
           sx={{ minWidth: 'auto', px: 3 }}
         >
          {loading ? <CircularProgress size={24} /> : <SearchIcon />}
        </Button>
      </Box>

      <Box sx={{ 
        position: 'relative', 
        height: 400, 
        mb: 2,
        '& .google-map': {
          cursor: 'grab',
          '&:active': {
            cursor: 'grabbing'
          }
        }
      }}>
                                                     {isApiKeyValid && scriptLoaded ? (
            <GoogleMap
              data-testid="google-map"
              mapContainerStyle={containerStyle}
              center={center}
              zoom={13}
              onClick={handleMapClick}
              onLoad={handleMapLoad}
              onUnmount={handleMapUnmount}
              options={{
                zoomControl: true,
                streetViewControl: false,
                mapTypeControl: false,
                fullscreenControl: false,
                gestureHandling: 'greedy',
                draggable: !disabled,
                scrollwheel: true,
                disableDoubleClickZoom: false
              }}
            >
              {markerPosition && (
                <Marker 
                  position={markerPosition} 
                  draggable={!disabled}
                  onDragEnd={handleMarkerDragEnd}
                />
              )}
            </GoogleMap>
          ) : !isApiKeyValid ? (
            <Box
              sx={{
                height: 400,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: '#f5f5f5',
                border: '1px solid #ddd',
                borderRadius: 1
              }}
            >
              <Typography variant="body1" color="textSecondary">
                Google Maps API 키가 필요합니다
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                height: 400,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: '#f5f5f5',
                border: '1px solid #ddd',
                borderRadius: 1
              }}
            >
              <CircularProgress />
              <Typography variant="body2" sx={{ ml: 2, color: '#666' }}>
                지도 로딩 중...
              </Typography>
            </Box>
          )}
        
                 {loading && (
           <Box
             sx={{
               position: 'absolute',
               top: 0,
               left: 0,
               right: 0,
               bottom: 0,
               display: 'flex',
               alignItems: 'center',
               justifyContent: 'center',
               bgcolor: 'rgba(255, 255, 255, 0.8)',
               zIndex: 1
             }}
           >
             <Box sx={{ textAlign: 'center' }}>
               <CircularProgress />
               <Typography variant="body2" sx={{ mt: 1, color: '#666' }}>
                 주소 조회 중...
               </Typography>
             </Box>
           </Box>
         )}
      </Box>

      <Typography variant="caption" color="textSecondary">
        {disabled ? '위치 정보를 표시하는 중입니다.' : '지도를 클릭하거나 마커를 드래그하여 위치를 선택하거나 주소를 검색하세요.'}
      </Typography>
    </Box>
  );
};

export default LocationPicker; 