import React, { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { Link } from 'react-router-dom';
import Slider from 'react-slick';
import { GET_MY_ALBUMS_QUERY, GET_USER_PHOTOS, DELETE_PHOTO_MUTATION } from '../graphql/queries';
import { useAuth } from '../contexts/AuthContext';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import './DashboardPage.css';

interface Photo {
  id: string;
  filename: string;
  originalFilename: string;
  filePath: string;
  title?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  takenAt?: string;
  createdAt: string;
  album?: {
    id: string;
    title: string;
  };
}

interface Album {
  id: string;
  title: string;
  description?: string;
  coverPhotoUrl?: string;
  photoCount?: number;
  photos?: Photo[];
}

interface DeletePhotoResponse {
  deletePhoto: {
    id: string;
    success: boolean;
    message: string;
  };
}

const AlbumSlider: React.FC<{ photos: Photo[] }> = ({ photos }) => {
  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    pauseOnHover: true,
    arrows: true,
    centerMode: true,
    centerPadding: '0px',
  };

  if (!photos || photos.length === 0) {
    return (
      <div className="album-placeholder">
        <span className="album-icon">📚</span>
      </div>
    );
  }

  return (
    <div className="album-slider">
      <Slider {...settings}>
        {photos.map((photo) => (
          <div key={photo.id}>
            <img
              src={`/photos/${photo.filename}`}
              alt={photo.title || photo.filename}
              className="album-slide-image"
            />
          </div>
        ))}
      </Slider>
    </div>
  );
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  
  const { data: albumsData, loading: albumsLoading } = useQuery(GET_MY_ALBUMS_QUERY);
  const { data: photosData, loading: photosLoading, refetch: refetchPhotos } = useQuery(GET_USER_PHOTOS);

  const [deletePhoto] = useMutation<DeletePhotoResponse>(DELETE_PHOTO_MUTATION, {
    onCompleted: (data) => {
      if (data.deletePhoto.success) {
        refetchPhotos();
        setDeleteModalOpen(false);
        setSelectedPhoto(null);
      } else {
        alert('사진 삭제 중 오류가 발생했습니다: ' + data.deletePhoto.message);
      }
    },
    onError: (error) => {
      alert('사진 삭제 중 오류가 발생했습니다: ' + error.message);
    }
  });

  const handleDeleteClick = (photo: Photo) => {
    setSelectedPhoto(photo);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (selectedPhoto) {
      await deletePhoto({
        variables: {
          photoId: selectedPhoto.id
        }
      });
    }
  };

  const albums = albumsData?.myAlbums || [];
  const photos = photosData?.userPhotos || [];
  const recentPhotos = [...photos]
    .sort((a: Photo, b: Photo) => {
      const dateA = new Date(a.createdAt);
      const dateB = new Date(b.createdAt);
      return dateB.getTime() - dateA.getTime();
    })
    .slice(0, 4);

  if (albumsLoading || photosLoading) {
    return (
      <div className="dashboard-page">
        <div className="loading-container">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>로딩 중...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <h1>안녕하세요, {user?.username}님!</h1>
          <p>오늘도 멋진 여행 사진을 공유해보세요</p>
        </header>

        <div className="dashboard-cards">
          <div className="card-item stat-card">
            <div className="stat-icon">📚</div>
            <div className="stat-content">
              <h3>{albums.length}</h3>
              <p>앨범</p>
            </div>
          </div>
          
          <div className="card-item stat-card">
            <div className="stat-icon">📸</div>
            <div className="stat-content">
              <h3>{photos.length}</h3>
              <p>사진</p>
            </div>
          </div>

          <Link to="/albums" className="card-item action-card">
            <div className="action-icon">📚</div>
            <div className="action-content">
              <h3>앨범 관리</h3>
              <p>앨범을 생성하고 관리하세요</p>
            </div>
          </Link>
          
          <Link to="/map" className="card-item action-card">
            <div className="action-icon">🗺️</div>
            <div className="action-content">
              <h3>지도 보기</h3>
              <p>사진의 위치를 지도에서 확인하세요</p>
            </div>
          </Link>
        </div>

        <div className="content-section">
          {photos.length > 0 && (
            <div className="recent-photos">
              <h2>최근 사진</h2>
              {recentPhotos.map((photo: Photo) => (
                <Link to={`/albums/${photo.album?.id || ''}`} key={photo.id} className="photo-item">
                  <img
                    src={`/photos/${photo.filename}`}
                    alt={photo.title || '사진'}
                    className="photo-thumbnail"
                  />
                  <div className="photo-info">
                    <p className="photo-caption">{photo.title || photo.originalFilename}</p>
                    <p className="photo-date">
                      {new Date(photo.takenAt || photo.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
              <div className="see-more">
                <Link to="/albums" className="see-more-link">
                  모든 사진 보기 →
                </Link>
              </div>
            </div>
          )}

          {albums.length > 0 && (
            <div className="recent-albums">
              <h2>내 앨범</h2>
              <div className="albums-grid">
                {albums.slice(0, 4).map((album: Album) => (
                  <Link key={album.id} to={`/albums/${album.id}`} className="album-item">
                    <div className="album-cover">
                      {album.photos && album.photos.length > 0 ? (
                        <AlbumSlider photos={album.photos} />
                      ) : (
                        <div className="album-placeholder">
                          <span className="album-icon">📚</span>
                        </div>
                      )}
                    </div>
                    <div className="album-info">
                      <h3>{album.title}</h3>
                      <p>{album.photos?.length || 0}개의 사진</p>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="see-more">
                <Link to="/albums" className="see-more-link">
                  모든 앨범 보기 →
                </Link>
              </div>
            </div>
          )}
        </div>

        {photos.length === 0 && albums.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h2>첫 번째 앨범을 만들어보세요!</h2>
            <p>소중한 여행의 순간들을 앨범으로 정리해보세요</p>
            <Link to="/albums" className="empty-action">
              앨범 만들기
            </Link>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>사진 삭제</h3>
              <p>정말로 이 사진을 삭제하시겠습니까?</p>
              <p className="modal-filename">{selectedPhoto?.title || selectedPhoto?.filename}</p>
              <div className="modal-actions">
                <button 
                  className="modal-button cancel"
                  onClick={() => {
                    setDeleteModalOpen(false);
                    setSelectedPhoto(null);
                  }}
                >
                  취소
                </button>
                <button 
                  className="modal-button delete"
                  onClick={handleConfirmDelete}
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage; 