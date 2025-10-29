import { useState, useEffect, useCallback } from 'react';

interface UseGoogleMapsReturn {
  isLoaded: boolean;
  loadError: Error | null;
  scriptLoaded: boolean;
  mapLoaded: boolean;
  setMapLoaded: (loaded: boolean) => void;
  setScriptLoaded: (loaded: boolean) => void;
}

// 전역 상태로 Google Maps API 로딩 상태 관리
let globalScriptLoaded = false;
let globalLoadError: Error | null = null;
let globalLoadPromise: Promise<void> | null = null;

export const useGoogleMaps = (): UseGoogleMapsReturn => {
  const [scriptLoaded, setScriptLoadedState] = useState(globalScriptLoaded);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(globalLoadError);

  // 전역 상태와 동기화
  useEffect(() => {
    if (globalScriptLoaded && !scriptLoaded) {
      setScriptLoadedState(true);
    }
    if (globalLoadError && !loadError) {
      setLoadError(globalLoadError);
    }
  }, [scriptLoaded, loadError]);

    const loadGoogleMapsScript = useCallback(() => {
    if (globalLoadPromise) {
      return globalLoadPromise;
    }

    if (globalScriptLoaded) {
      setScriptLoadedState(true);
      return Promise.resolve();
    }

    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === 'your_google_maps_api_key_here') {
      const error = new Error('Google Maps API 키가 설정되지 않았습니다.');
      globalLoadError = error;
      setLoadError(error);
      return Promise.reject(error);
    }

    // 이미 스크립트가 로드되어 있는지 확인
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existingScript) {
      globalScriptLoaded = true;
      setScriptLoadedState(true);
      return Promise.resolve();
    }

    globalLoadPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;

      script.onload = () => {
        globalScriptLoaded = true;
        setScriptLoadedState(true);
        resolve();
      };

      script.onerror = () => {
        const error = new Error('Google Maps 스크립트 로드에 실패했습니다.');
        globalLoadError = error;
        setLoadError(error);
        reject(error);
      };

      document.head.appendChild(script);
    });

    return globalLoadPromise;
  }, []);

  useEffect(() => {
    loadGoogleMapsScript().catch(() => {
      // 에러는 이미 처리됨
    });
  }, [loadGoogleMapsScript]);

  return {
    isLoaded: scriptLoaded && !loadError,
    loadError,
    scriptLoaded,
    mapLoaded,
    setMapLoaded,
    setScriptLoaded: setScriptLoadedState
  };
};
