import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { useQuery } from '@apollo/client';
import { GET_ALBUMS } from '../graphql/queries';
import './AlbumsPage.css';
import { Link } from 'react-router-dom';
import { FaPlus, FaSearch, FaTh, FaList, FaCamera } from 'react-icons/fa';
import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import { config } from '../config';

interface Photo {
  id: string;
  filename: string;
  filePath: string;
}

interface Album {
  id: string;
  title: string;
  description: string;
  coverPhotoUrl: string;
  photoCount: number;
  createdAt: string;
  photos?: Photo[];
}

const getPhotoUrl = (filename: string) => `${config.apiUrl}/photos/${filename}`;

const AlbumThumbnail: React.FC<{ album: Album }> = ({ album }) => {
  const sliderSettings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    pauseOnHover: true,
    arrows: true
  };

  if (!album.photos || album.photos.length === 0) {
    return (
      <div className="album-thumbnail">
        <div className="empty-thumbnail">
          <FaCamera />
        </div>
      </div>
    );
  }

  return (
    <div className="album-thumbnail">
      <div className="album-slider">
        <Slider {...sliderSettings}>
          {album.photos.map((photo) => (
            <div key={photo.id} className="slide">
              <img src={getPhotoUrl(photo.filename)} alt="" />
            </div>
          ))}
        </Slider>
      </div>
    </div>
  );
};

const AlbumsPage: React.FC = () => {
  const { loading, error, data } = useQuery(GET_ALBUMS);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  if (loading) return <div className="loading-container"><div className="loading-spinner">Loading...</div></div>;
  if (error) return <div>Error: {error.message}</div>;

  const albums = data?.myAlbums || [];
  
  const filteredAlbums = albums.filter((album: Album) => 
    album.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    album.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="albums-page">
      <div className="albums-container">
        <div className="albums-header">
          <div className="header-content">
            <h1><span className="album-icon">📚</span> 앨범</h1>
            <p>소중한 추억을 앨범으로 관리하세요</p>
          </div>
        </div>

        <div className="albums-toolbar">
          <div className="toolbar-content">
            <div className="album-stats">
              <span>전체 {albums.length}개의 앨범</span>
            </div>
            <button 
              className={`search-toggle-btn ${isSearchOpen ? 'active' : ''}`}
              onClick={() => setIsSearchOpen(!isSearchOpen)}
            >
              <FaSearch className="search-icon" />
            </button>
          </div>
          {isSearchOpen && (
            <div className="search-box">
              <FaSearch className="search-icon" />
              <input
                type="text"
                placeholder="앨범 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
            </div>
          )}
        </div>
        
        <div className={`albums-grid ${viewMode}`}>
          {filteredAlbums.map((album: Album) => (
            <Link to={`/albums/${album.id}`} className="album-card" key={album.id}>
              <AlbumThumbnail album={album} />
              <div className="album-info">
                <h3>{album.title}</h3>
                <p className="album-description">{album.description}</p>
                <div className="album-meta">
                  사진 {album.photoCount}장
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 플로팅 버튼을 Portal로 body에 직접 렌더링 */}
      {ReactDOM.createPortal(
        <Link to="/albums/create" className="unified-fab">
          <FaPlus size={20} />
        </Link>,
        document.body
      )}
    </div>
  );
};

export default AlbumsPage; 