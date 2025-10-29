import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { GET_USER_PHOTOS, GET_PHOTO_COMMENTS, CREATE_COMMENT, DELETE_COMMENT, GET_MY_ALBUMS_QUERY } from '../graphql/queries';
import { Photo } from '../types/photo';
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { FaPaperPlane, FaRegCommentDots, FaTrash, FaTimes, FaExpand, FaCompress, FaCrosshairs, FaComment } from 'react-icons/fa';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useAuth } from '../contexts/AuthContext';
import { useGoogleMaps } from '../hooks/useGoogleMaps';
import './MapPage.css';



// 지도 컨테이너 스타일
const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

// 기본 중심 좌표 (서울)
const defaultCenter = {
  lat: 37.5665,
  lng: 126.9780,
};

interface LocationGroup {
  position: { lat: number; lng: number };
  photos: Photo[];
}

export const MapPage: React.FC = () => {
  const { isLoaded, loadError } = useGoogleMaps();



  const { loading: photosLoading, error: photosError, data: photosData } = useQuery(GET_USER_PHOTOS);
  const { data: albumsData } = useQuery(GET_MY_ALBUMS_QUERY);
  const [selectedGroup, setSelectedGroup] = useState<LocationGroup | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<Photo | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { user } = useAuth();

  // 댓글 데이터 쿼리
  const { data: commentsData, loading: commentsLoading, refetch: refetchComments } = useQuery(GET_PHOTO_COMMENTS, {
    variables: { photoId: selectedImage?.id || '' },
    skip: !selectedImage,
  });

  // 댓글 작성 뮤테이션
  const [createComment] = useMutation(CREATE_COMMENT, {
    onCompleted: () => {
      refetchComments();
    },
  });

  const [deleteComment] = useMutation(DELETE_COMMENT, {
    onCompleted: () => {
      refetchComments();
    },
  });

  const handleDeleteComment = async (commentId: string) => {
    if (window.confirm('댓글을 삭제하시겠습니까?')) {
      try {
        await deleteComment({
          variables: { id: commentId },
        });
      } catch (error) {
        console.error('댓글 삭제 실패:', error);
        alert('댓글 삭제에 실패했습니다. 다시 시도해주세요.');
      }
    }
  };



  // 마커 이미지 URL을 생성하는 함수
  const createMarkerImageUrl = React.useCallback((filename: string) => {
    const canvas = document.createElement('canvas');
    const size = 54; // 테두리를 위해 크기를 약간 늘림
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    const markerUrl = `/photos/${filename}`;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = markerUrl;
    
    return new Promise<string>((resolve) => {
      img.onload = () => {
        if (ctx) {
          // 배경 (그림자)
          ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 2;
          
          // 이미지를 그립니다
          ctx.beginPath();
          ctx.roundRect(2, 2, size - 4, size - 4, 8);
          ctx.clip();
          ctx.drawImage(img, 2, 2, size - 4, size - 4);
          
          // 테두리
          ctx.strokeStyle = 'white';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        resolve(canvas.toDataURL());
      };
    });
  }, []);

  // 선택된 앨범의 날짜 목록 생성
  const availableDates = useMemo<string[]>(() => {
    if (!photosData?.userPhotos || !selectedAlbumId) return [] as string[];
    
    const dates = photosData.userPhotos
      .filter((photo: Photo) => photo.album?.id === selectedAlbumId && photo.takenAt)
      .map((photo: Photo) => {
        if (!photo.takenAt) return null;
        const date = new Date(photo.takenAt);
        return date.toISOString().split('T')[0];
      })
      .filter((date: string | null): date is string => date !== null);
    
    return Array.from(new Set(dates)).sort().reverse() as string[];
  }, [photosData?.userPhotos, selectedAlbumId]);

  // 앨범 선택이 변경되면 날짜 선택 초기화
  useEffect(() => {
    setSelectedDate(null);
  }, [selectedAlbumId]);

  const photos = useMemo(() => {
    console.log('Photos Data:', photosData);  // 데이터 로깅 추가
    const allPhotos = photosData?.userPhotos || [];
    console.log('All Photos:', allPhotos);  // 데이터 로깅 추가
    let filtered = allPhotos;

    if (selectedAlbumId) {
      filtered = filtered.filter((photo: Photo) => photo.album?.id === selectedAlbumId);
    }

    if (selectedDate) {
      filtered = filtered.filter((photo: Photo) => {
        if (!photo.takenAt) return false;
        const photoDate = new Date(photo.takenAt).toISOString().split('T')[0];
        return photoDate === selectedDate;
      });
    }

    console.log('Filtered Photos:', filtered);  // 데이터 로깅 추가
    return filtered;
  }, [photosData?.userPhotos, selectedAlbumId, selectedDate]);

  const photosWithLocation = useMemo(() => {
    const filtered = photos.filter((photo: Photo) => 
      photo.hasLocation && 
      photo.latitude && 
      photo.longitude &&
      typeof photo.latitude === 'number' &&
      typeof photo.longitude === 'number' &&
      !(photo.latitude === 0 && photo.longitude === 0)
    );
    console.log('Photos with location:', filtered);
    return filtered;
  }, [photos]);

  // 가장 최근 사진의 위치를 계산
  const latestPhotoCenter = useMemo(() => {
    if (photosWithLocation.length === 0) {
      return defaultCenter;
    }

    // 날짜순으로 정렬 (최신순)
    const sortedPhotos = [...photosWithLocation].sort((a: Photo, b: Photo) => {
      const dateA = new Date(a.createdAt || a.takenAt || 0);
      const dateB = new Date(b.createdAt || b.takenAt || 0);
      return dateB.getTime() - dateA.getTime(); // 최신순 정렬
    });

    const latestPhoto = sortedPhotos[0];
    console.log('Latest photo for center:', latestPhoto);
    
    return {
      lat: latestPhoto.latitude,
      lng: latestPhoto.longitude,
    };
  }, [photosWithLocation]);

  const onMapLoad = React.useCallback((map: google.maps.Map) => {
    setMap(map);
    
    // 지도 로드 후 가장 최근 사진의 위치로 이동
    if (photosWithLocation.length > 0) {
      setTimeout(() => {
        map.panTo(latestPhotoCenter);
      }, 100);
    }
  }, [photosWithLocation.length, latestPhotoCenter]);

  // 위치별로 사진 그룹화
  const locationGroups = useMemo(() => {
    const groups = new Map<string, LocationGroup>();
    
    photosWithLocation.forEach((photo: Photo) => {
      if (!photo.latitude || !photo.longitude) return;
      const key = `${photo.latitude.toFixed(6)},${photo.longitude.toFixed(6)}`;
      if (!groups.has(key)) {
        groups.set(key, {
          position: { 
            lat: photo.latitude, 
            lng: photo.longitude 
          },
          photos: []
        });
      }
      groups.get(key)?.photos.push(photo);
    });

    const result = Array.from(groups.values());
    console.log('Location Groups:', result);
    return result;
  }, [photosWithLocation]);

  // 마커 이미지 URL 상태 관리
  const [markerUrls, setMarkerUrls] = useState<Map<string, string>>(new Map());

  // 마커 이미지 URL 생성
  useEffect(() => {
    const loadMarkerImages = async () => {
      const newMarkerUrls = new Map<string, string>();
      
      for (const group of locationGroups) {
        const key = `${group.position.lat}-${group.position.lng}`;
        const url = await createMarkerImageUrl(group.photos[0].filename);
        newMarkerUrls.set(key, url);
      }
      
      setMarkerUrls(newMarkerUrls);
    };
    
    loadMarkerImages();
  }, [locationGroups, createMarkerImageUrl]);

  const handleMarkerClick = async (group: LocationGroup) => {
    console.log('Marker clicked:', group);
    try {
      const geocoder = new google.maps.Geocoder();
      const result = await geocoder.geocode({
        location: {
          lat: group.position.lat,
          lng: group.position.lng
        }
      });
      
      if (result.results[0]) {
        // 주소 컴포넌트에서 필요한 부분만 추출
        const addressComponents = result.results[0].address_components;
        const cityComponent = addressComponents.find(component => 
          component.types.includes('administrative_area_level_1') || 
          component.types.includes('locality')
        );
        const districtComponent = addressComponents.find(component =>
          component.types.includes('sublocality_level_1') ||
          component.types.includes('administrative_area_level_2')
        );
        const neighborhoodComponent = addressComponents.find(component =>
          component.types.includes('sublocality_level_2') ||
          component.types.includes('neighborhood')
        );

        const address = [
          cityComponent?.long_name,
          districtComponent?.long_name,
          neighborhoodComponent?.long_name
        ].filter(Boolean).join(' ');

        setSelectedAddress(address || '주소 없음');
      } else {
        setSelectedAddress('주소 없음');
      }
    } catch (error) {
      console.error('Geocoding failed:', error);
      setSelectedAddress('주소 없음');
    }
    setSelectedGroup(group);
    console.log('Selected group set:', group);
  };

  const handleImageClick = async (photo: Photo) => {
    // 스크롤을 완전히 고정
    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    
    // 사진에 위치 정보가 있으면 주소를 가져옴
    if (photo.hasLocation && photo.latitude && photo.longitude) {
      try {
        const geocoder = new google.maps.Geocoder();
        const result = await geocoder.geocode({
          location: {
            lat: photo.latitude,
            lng: photo.longitude
          }
        });
        
        if (result.results[0]) {
          // 주소 컴포넌트에서 필요한 부분만 추출
          const addressComponents = result.results[0].address_components;
          const cityComponent = addressComponents.find(component => 
            component.types.includes('administrative_area_level_1') || 
            component.types.includes('locality')
          );
          const districtComponent = addressComponents.find(component =>
            component.types.includes('sublocality_level_1') ||
            component.types.includes('administrative_area_level_2')
          );
          const neighborhoodComponent = addressComponents.find(component =>
            component.types.includes('sublocality_level_2') ||
            component.types.includes('neighborhood')
          );

          const address = [
            cityComponent?.long_name,
            districtComponent?.long_name,
            neighborhoodComponent?.long_name
          ].filter(Boolean).join(' ');

          // 사진 객체에 주소 정보 추가
          const photoWithAddress = {
            ...photo,
            locationAddress: address || '주소 없음'
          };
          setSelectedImage(photoWithAddress);
        } else {
          setSelectedImage(photo);
        }
      } catch (error) {
        console.error('Geocoding failed:', error);
        setSelectedImage(photo);
      }
    } else {
      setSelectedImage(photo);
    }
    
    // 모달이 확실히 보이도록 강제 스타일 적용
    setTimeout(() => {
      const modal = document.querySelector('.photo-modal') as HTMLElement;
      if (modal) {
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.zIndex = '999999';
        modal.style.display = 'flex';
        modal.style.justifyContent = 'center';
        modal.style.alignItems = 'center';
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
      }
    }, 10);
  };

  // 모달 닫기 핸들러
  const closeModal = () => {
    // 스크롤 위치 복원
    const scrollY = document.body.style.top;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    
    if (scrollY) {
      window.scrollTo(0, parseInt(scrollY || '0') * -1);
    }
    
    setSelectedImage(null);
    setIsCommentOpen(false);
    setCommentText('');
  };

  // 컴포넌트 언마운트 시 스크롤 복원
  useEffect(() => {
    return () => {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, []);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedImage) return;
    
    try {
      await createComment({
        variables: {
          input: {
            content: commentText.trim(),
            photoId: selectedImage.id,
          },
        },
      });
      setCommentText('');
      setIsCommentOpen(false);
    } catch (error) {
      console.error('댓글 작성 실패:', error);
      alert('댓글 작성에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const centerToLatestPhoto = () => {
    if (map && photosWithLocation.length > 0) {
      map.panTo(latestPhotoCenter);
      map.setZoom(13); // 적절한 줌 레벨로 설정
    }
  };

  // ESC 키로 전체 화면 종료
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  // 전체 화면 모드에서 페이지 스크롤 방지 및 상단 요소 숨기기
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
      
      // 상단 헤더 요소들 강제 숨기기
      const headerElements = document.querySelectorAll('.map-header, .map-toolbar, .header-content, .toolbar-content, .map-stats, .filter-container, .map-icon');
      headerElements.forEach(element => {
        (element as HTMLElement).style.display = 'none';
        (element as HTMLElement).style.visibility = 'hidden';
        (element as HTMLElement).style.opacity = '0';
        (element as HTMLElement).style.height = '0';
        (element as HTMLElement).style.margin = '0';
        (element as HTMLElement).style.padding = '0';
      });
    } else {
      document.body.style.overflow = '';
      
      // 상단 헤더 요소들 복원
      const headerElements = document.querySelectorAll('.map-header, .map-toolbar, .header-content, .toolbar-content, .map-stats, .filter-container, .map-icon');
      headerElements.forEach(element => {
        (element as HTMLElement).style.display = '';
        (element as HTMLElement).style.visibility = '';
        (element as HTMLElement).style.opacity = '';
        (element as HTMLElement).style.height = '';
        (element as HTMLElement).style.margin = '';
        (element as HTMLElement).style.padding = '';
      });
    }

    return () => {
      document.body.style.overflow = '';
      // 컴포넌트 언마운트 시 스타일 복원
      const headerElements = document.querySelectorAll('.map-header, .map-toolbar, .header-content, .toolbar-content, .map-stats, .filter-container, .map-icon');
      headerElements.forEach(element => {
        (element as HTMLElement).style.display = '';
        (element as HTMLElement).style.visibility = '';
        (element as HTMLElement).style.opacity = '';
        (element as HTMLElement).style.height = '';
        (element as HTMLElement).style.margin = '';
        (element as HTMLElement).style.padding = '';
      });
    };
  }, [isFullscreen]);

  const formatDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: ko });
    } catch (error) {
      return '날짜 정보 없음';
    }
  };

  const getUserColor = (username: string) => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    const index = username.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (loadError) return <div>지도를 불러오는데 실패했습니다.</div>;
  if (photosLoading) return <div>로딩 중...</div>;
  if (photosError) return <div>오류가 발생했습니다: {photosError.message}</div>;
  if (!isLoaded) return <div>지도를 불러오는 중...</div>;

  return (
    <div className={`map-page ${isFullscreen ? 'fullscreen' : ''}`}>
      <div className="map-container">
        <div className="map-header">
          <div className="header-content">
            <h1><span className="map-icon">🗺️</span> 사진 지도</h1>
            <p>추억이 담긴 장소를 둘러보세요</p>
          </div>
        </div>
        <div className="map-toolbar">
          <div className="toolbar-content">
            <div className="map-stats">
              <span>📸 전체 사진: {photos.length}장</span>
            </div>
            <div className="filter-container">
              <div className="album-selector">
                <select
                  value={selectedAlbumId || ''}
                  onChange={(e) => setSelectedAlbumId(e.target.value || null)}
                  className="album-select"
                >
                  <option value="">모든 앨범</option>
                  {albumsData?.myAlbums?.map((album: any) => (
                    <option key={album.id} value={album.id}>
                      {album.title} ({album.photoCount}장)
                    </option>
                  ))}
                </select>
              </div>
              {selectedAlbumId && availableDates.length > 0 && (
                <div className="date-selector">
                  <select
                    value={selectedDate || ''}
                    onChange={(e) => setSelectedDate(e.target.value || null)}
                    className="date-select"
                  >
                    <option value="">모든 날짜</option>
                    {availableDates.map((date: string) => (
                      <option key={date} value={date}>
                        {new Date(date).toLocaleDateString()}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      {selectedImage && (
        <div 
          className="photo-modal"
          style={{
            position: 'fixed',
            top: '0px',
            left: '0px',
            right: '0px',
            bottom: '0px',
            width: '100vw',
            height: '100vh',
            zIndex: 1000000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'transparent',
            margin: 0,
            padding: 0,
            transform: 'none',
            inset: 0,
            isolation: 'isolate',
            contain: 'layout style paint'
          }}
        >
          <div className="modal-overlay" onClick={closeModal} />
          <div className="modal-content">
            <button className="modal-close" onClick={closeModal}>
              <FaTimes size={24} />
            </button>
            
            <div className="modal-image-container">
              <img
                src={`/photos/${selectedImage.filename}`}
                alt={selectedImage.title || selectedImage.originalFilename}
                className="modal-image"
              />
            </div>
            
            <div className="modal-info">
              <h3 className="modal-title">
                {selectedImage.title || selectedImage.originalFilename}
              </h3>
              
              <div className="modal-details">
                {selectedImage.hasLocation && selectedImage.locationAddress && (
                  <div className="detail-item">
                    <span className="detail-icon">📍</span>
                    <span className="detail-text">{selectedImage.locationAddress}</span>
                  </div>
                )}
                
                <div className="detail-item">
                  <span className="detail-icon">📅</span>
                  <span className="detail-text">
                    {new Date(selectedImage.takenAt || selectedImage.createdAt || '').toLocaleString()}
                  </span>
                </div>
              </div>

              {/* 댓글 섹션 */}
              <div className="comments-section">
                <h4 className="comments-title">💬 댓글 ({commentsData?.photoComments?.length || 0})</h4>
                
                {commentsLoading ? (
                  <div className="comments-loading">
                    <div className="spinner-small"></div>
                    <span>댓글 로딩 중...</span>
                  </div>
                ) : commentsData?.photoComments?.length > 0 ? (
                  <div className="comments-list">
                    {commentsData.photoComments.map((comment: any) => (
                      <div 
                        key={comment.id} 
                        className={`comment-item ${comment.user.id === user?.id ? 'own-comment' : 'other-comment'}`}
                      >
                        <div className="comment-header">
                          <span className="comment-author">{comment.user.username}</span>
                          <div className="comment-actions">
                            <span className="comment-date">
                              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: ko })}
                            </span>
                            {comment.user.id === user?.id && (
                              <button 
                                className="delete-comment"
                                onClick={() => handleDeleteComment(comment.id)}
                                title="댓글 삭제"
                              >
                                <FaTrash size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="comment-text">{comment.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-comments">
                    <span>첫 번째 댓글을 남겨보세요!</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* 플로팅 댓글 버튼 */}
          <button 
            className="floating-comment-btn"
            onClick={() => setIsCommentOpen(!isCommentOpen)}
            title={isCommentOpen ? "댓글 입력 닫기" : "댓글 작성"}
          >
            <FaComment />
          </button>

          {/* 토글 가능한 댓글 입력창 */}
          {isCommentOpen && (
            <div className="comment-form-wrapper">
              <form className="comment-form" onSubmit={handleCommentSubmit}>
                <div className="comment-form-container">
                  <textarea
                    className="comment-input"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="댓글을 입력하세요..."
                    rows={2}
                  />
                  <button type="submit" className="comment-submit">
                    작성
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      <div className={`map-content ${isFullscreen ? 'fullscreen' : ''}`}>
        <button 
          className="fullscreen-button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "전체 화면 종료" : "전체 화면 보기"}
        >
          {isFullscreen ? <FaCompress size={16} /> : <FaExpand size={16} />}
        </button>
        <button 
          className="center-button"
          onClick={centerToLatestPhoto}
          title="최근 사진으로 이동"
          disabled={photosWithLocation.length === 0}
        >
          <FaCrosshairs size={16} />
        </button>
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          zoom={12}
          center={latestPhotoCenter}
          onLoad={onMapLoad}
          onClick={() => setSelectedGroup(null)}
          options={{
            styles: [
              {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }],
              },
            ],
            mapTypeControl: false, // LocationPicker와 동일하게 비활성화
            fullscreenControl: false, // LocationPicker와 동일하게 비활성화
            streetViewControl: false, // LocationPicker와 동일하게 비활성화
            zoomControl: true,
            // LocationPicker와 동일한 설정
            gestureHandling: 'greedy',
            draggable: true,
            scrollwheel: true,
            disableDoubleClickZoom: false
          }}
        >
          {locationGroups.map((group, index) => {
            const size = new google.maps.Size(54, 54);
            const point = new google.maps.Point(27, 27);
            const key = `${group.position.lat}-${group.position.lng}`;
            const markerUrl = markerUrls.get(key);
            
            if (!markerUrl) return null;
            
            return (
              <Marker
                key={`${group.position.lat}-${group.position.lng}-${index}`}
                position={group.position}
                onClick={() => handleMarkerClick(group)}
                icon={{
                  url: markerUrl,
                  scaledSize: size,
                  anchor: point,
                }}
                label={{
                  text: String(group.photos.length),
                  color: "#FFFFFF",
                  fontSize: "13px",
                  fontWeight: "bold",
                  className: "marker-label"
                }}
              />
            );
          })}

          {selectedGroup && (
            <InfoWindow
              position={selectedGroup.position}
              onCloseClick={() => {
                console.log('InfoWindow close clicked');
                setSelectedGroup(null);
                setSelectedAddress('');
              }}
            >
              <div>
                <div className="location-info">
                  <button 
                    className="close-button"
                    onClick={() => setSelectedGroup(null)}
                  >
                    ✕
                  </button>
                  <p>
                    <span>📸</span> {selectedGroup.photos[0].title || '제목 없음'}
                  </p>
                  <p>
                    <span>📍</span> {selectedAddress}
                  </p>
                  {selectedGroup.photos[0].takenAt && (
                    <p>
                      <span>📅</span> {new Date(selectedGroup.photos[0].takenAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="photo-grid">
                  {selectedGroup.photos.map((photo) => (
                    <div 
                      key={photo.id}
                      className="photo-item"
                      onClick={() => handleImageClick(photo)}
                    >
                      <img
                        src={`/photos/${photo.filename}`}
                        alt={photo.title || '사진'}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>
      </div>
    </div>
  );
}; 