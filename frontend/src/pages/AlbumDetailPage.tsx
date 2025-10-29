import React from 'react';
import ReactDOM from 'react-dom';
import { useQuery, useMutation } from '@apollo/client';
import { useParams, Link } from 'react-router-dom';
import { GET_PHOTOS_BY_ALBUM_QUERY, GET_MY_ALBUMS_QUERY, GET_PHOTO_COMMENTS, CREATE_COMMENT, DELETE_COMMENT } from '../graphql/queries';
import { config } from '../config';
import { FaPlus, FaTimes, FaTrash, FaComment } from 'react-icons/fa';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import './AlbumDetailPage.css';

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
  fileSize: string;
  mimeType: string;
  width?: number;
  height?: number;
  hasLocation: boolean;
  album?: {
    id: string;
    title: string;
  };
  user?: {
    id: string;
    username: string;
  };
  locationAddress?: string; // 추가된 필드
}

interface Album {
  id: string;
  title: string;
  description?: string;
  isPublic: boolean;
  coverPhotoUrl?: string;
  createdAt: string;
  updatedAt: string;
  photoCount: number;
  user?: {
    id: string;
    username: string;
  };
}

interface PhotosByDate {
  [date: string]: Photo[];
}

const AlbumDetailPage: React.FC = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const { user } = useAuth();
  const [selectedPhoto, setSelectedPhoto] = React.useState<Photo | null>(null);
  const [commentText, setCommentText] = React.useState('');
  const [isCommentFormOpen, setIsCommentFormOpen] = React.useState(false);
  

  
  const { data: albumsData, loading: albumsLoading, error: albumsError } = useQuery(GET_MY_ALBUMS_QUERY);
  const { data: photosData, loading: photosLoading, error: photosError } = useQuery(GET_PHOTOS_BY_ALBUM_QUERY, {
    variables: { albumId: albumId },
    skip: !albumId,
    fetchPolicy: 'network-only'
  });

  // 댓글 데이터 쿼리
  const { data: commentsData, loading: commentsLoading, refetch: refetchComments, error: commentsError } = useQuery(GET_PHOTO_COMMENTS, {
    variables: { photoId: selectedPhoto?.id || '' },
    skip: !selectedPhoto,
    fetchPolicy: 'cache-and-network', // 캐시와 네트워크 모두 확인
    notifyOnNetworkStatusChange: true, // 네트워크 상태 변경 알림
    onCompleted: (data) => {
      console.log('댓글 데이터 로드 완료:', data);
    },
    onError: (error) => {
      console.error('댓글 데이터 로드 오류:', error);
    }
  });

  // 댓글 데이터 디버깅
  React.useEffect(() => {
    if (selectedPhoto) {
      console.log('선택된 사진 ID:', selectedPhoto.id);
      console.log('댓글 데이터:', commentsData);
      console.log('댓글 로딩 상태:', commentsLoading);
      console.log('댓글 오류:', commentsError);
    }
  }, [selectedPhoto, commentsData, commentsLoading, commentsError]);

  // 댓글 작성 뮤테이션
  const [createComment] = useMutation(CREATE_COMMENT, {
    onCompleted: (data) => {
      console.log('댓글 작성 완료:', data);
      // 강제 새로고침으로 최신 댓글 목록 가져오기
      refetchComments();
      setCommentText('');
    },
    onError: (error) => {
      console.error('댓글 작성 오류:', error);
    }
  });

  // 댓글 삭제 뮤테이션
  const [deleteComment] = useMutation(DELETE_COMMENT, {
    onCompleted: (data) => {
      console.log('댓글 삭제 완료:', data);
      // 강제 새로고침으로 최신 댓글 목록 가져오기
      refetchComments();
    },
    onError: (error) => {
      console.error('댓글 삭제 오류:', error);
    }
  });

  const albums: Album[] = albumsData?.myAlbums || [];
  const album = albums.find(a => a.id === albumId);
  const photos: Photo[] = photosData?.photosByAlbum || [];

  // 날짜별로 사진 그룹화
  const photosByDate: PhotosByDate = photos.reduce((acc, photo) => {
    const date = photo.takenAt 
      ? new Date(photo.takenAt).toLocaleDateString()
      : new Date(photo.createdAt).toLocaleDateString();
    
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(photo);
    return acc;
  }, {} as PhotosByDate);

  // 날짜순으로 정렬된 날짜 키들
  const sortedDates = Object.keys(photosByDate).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );



  const formatDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: ko });
    } catch (error) {
      return '날짜 정보 없음';
    }
  };

  // 유저명을 기반으로 색상 생성
  const getUserColor = (username: string) => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
      '#F8C471', '#82E0AA', '#F1948A', '#85C1E9', '#D7BDE2'
    ];
    const hash = username.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    return colors[Math.abs(hash) % colors.length];
  };

  // 댓글 텍스트 변경 핸들러
  const handleCommentChange = React.useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCommentText(e.target.value);
  }, []);

  // 댓글 제출 핸들러
  const handleCommentSubmit = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedPhoto) return;
    
    try {
      await createComment({
        variables: {
          input: {
            content: commentText.trim(),
            photoId: selectedPhoto.id,
          },
        },
      });
      setIsCommentFormOpen(false);
    } catch (error) {
      console.error('댓글 작성 실패:', error);
      alert('댓글 작성에 실패했습니다. 다시 시도해주세요.');
    }
  }, [commentText, selectedPhoto, createComment]);

  // 댓글 폼 토글 핸들러
  const toggleCommentForm = React.useCallback(() => {
    if (isCommentFormOpen) {
      // 폼 닫기
      setIsCommentFormOpen(false);
      setCommentText('');
    } else {
      // 폼 열기
      setIsCommentFormOpen(true);
      setCommentText('');
    }
  }, [isCommentFormOpen]);



  // 댓글 삭제 핸들러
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

  // 사진 선택 핸들러
  const handlePhotoClick = (photo: Photo) => {
    // 현재 스크롤 위치 저장
    const scrollY = window.scrollY;
    
    // 부모창 스크롤 완전 차단
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0px';
    document.body.style.width = '100%';
    document.body.style.height = '100%';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    
    // 스크롤 위치를 데이터 속성으로 저장
    document.body.setAttribute('data-scroll-y', scrollY.toString());
    
    setSelectedPhoto(photo);
  };

  // 모달 닫기 핸들러
  const closeModal = () => {
    // 저장된 스크롤 위치 가져오기
    const savedScrollY = document.body.getAttribute('data-scroll-y');
    
    // 모든 스타일 초기화
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.width = '';
    document.body.style.height = '';
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    
    // 데이터 속성 제거
    document.body.removeAttribute('data-scroll-y');
    
    // 스크롤 위치 복원
    if (savedScrollY) {
      window.scrollTo(0, parseInt(savedScrollY));
    }
    
    // 댓글 폼 상태 초기화
    setIsCommentFormOpen(false);
    setCommentText('');
    setSelectedPhoto(null);
  };

  // 컴포넌트 언마운트 시 스크롤 복원
  React.useEffect(() => {
    return () => {
      // 모든 스타일 완전 초기화
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      document.body.removeAttribute('data-scroll-y');
    };
  }, []);

  // 모달을 html 요소에 직접 렌더링
  const getModalContainer = () => {
    let container = document.getElementById('modal-root');
    if (!container) {
      container = document.createElement('div');
      container.id = 'modal-root';
      // html 요소에 직접 추가하여 body 영향 회피
      document.documentElement.appendChild(container);
    }
    
    // 컨테이너를 뷰포트 기준으로 완전 고정
    container.style.cssText = `
      position: fixed !important;
      top: 0px !important;
      left: 0px !important;
      right: 0px !important;
      bottom: 0px !important;
      width: 100vw !important;
      height: 100vh !important;
      z-index: 999999 !important;
      pointer-events: none !important;
      margin: 0 !important;
      padding: 0 !important;
      transform: none !important;
      inset: 0 !important;
    `;
    
    return container;
  };

  // 댓글 입력 컴포넌트 분리
  const CommentForm = React.memo(() => {
    const inputRef = React.useRef<HTMLTextAreaElement>(null);

    // 사진 깜빡임 방지를 위해 상태 업데이트 최소화
    const handleInputChange = React.useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
      // 상태 업데이트 없이 DOM만 관리 (깜빡임 방지)
      // setCommentText는 제출 시에만 업데이트
    }, []);

    // 폼 제출 시 input 값 사용
    const handleFormSubmit = React.useCallback((e: React.FormEvent) => {
      e.preventDefault();
      if (inputRef.current) {
        const value = inputRef.current.value.trim();
        if (value && selectedPhoto) {
          // 기존 handleCommentSubmit 로직 실행
          createComment({
            variables: {
              input: {
                content: value,
                photoId: selectedPhoto.id,
              },
            },
          }).then((result) => {
            console.log('댓글 생성 결과:', result);
            // 댓글 목록 강제 새로고침 (여러 방법 시도)
            setTimeout(() => {
              refetchComments();
            }, 100);
            setIsCommentFormOpen(false);
            if (inputRef.current) {
              inputRef.current.value = '';
            }
            setCommentText('');
          }).catch((error) => {
            console.error('댓글 작성 실패:', error);
            alert('댓글 작성에 실패했습니다. 다시 시도해주세요.');
          });
        }
      }
    }, [selectedPhoto, createComment, refetchComments]);

    React.useEffect(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        // 기존 텍스트가 있다면 설정
        if (commentText) {
          inputRef.current.value = commentText;
          // 커서를 텍스트 끝으로 이동
          const length = commentText.length;
          inputRef.current.setSelectionRange(length, length);
        }
      }
    }, []);

    return (
      <div 
        className="floating-comment-form"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleFormSubmit}>
          <div className="floating-form-container">
            <textarea
              ref={inputRef}
              className="floating-comment-input"
              defaultValue={commentText}
              onChange={handleInputChange}
              placeholder="댓글을 입력하세요..."
              rows={3}
            />
            <div className="floating-form-actions">
              <button 
                type="button"
                className="cancel-btn"
                onClick={() => setIsCommentFormOpen(false)}
              >
                취소
              </button>
              <button 
                type="submit" 
                className="submit-btn"
              >
                전송
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  });

  // 모달 컴포넌트
  const PhotoModal = ({ photo }: { photo: Photo }) => {
    const modalContainer = getModalContainer();
    
    React.useEffect(() => {
      // 모달이 열릴 때 컨테이너 활성화
      modalContainer.style.pointerEvents = 'auto';
      
      // 모달 위치를 강제로 재설정
      setTimeout(() => {
        const modal = document.querySelector('.photo-modal') as HTMLElement;
        if (modal) {
          modal.style.cssText = `
            position: fixed !important;
            top: 0px !important;
            left: 0px !important;
            right: 0px !important;
            bottom: 0px !important;
            width: 100vw !important;
            height: 100vh !important;
            z-index: 1000000 !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            background: transparent !important;
            margin: 0 !important;
            padding: 0 !important;
            transform: none !important;
            inset: 0 !important;
          `;
        }
        
        // 컨테이너 위치도 재확인
        modalContainer.style.cssText = `
          position: fixed !important;
          top: 0px !important;
          left: 0px !important;
          right: 0px !important;
          bottom: 0px !important;
          width: 100vw !important;
          height: 100vh !important;
          z-index: 999999 !important;
          pointer-events: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          transform: none !important;
          inset: 0 !important;
        `;
      }, 10);
      
      return () => {
        // 모달이 닫힐 때 컨테이너 비활성화
        modalContainer.style.pointerEvents = 'none';
      };
    }, [modalContainer]);

    return ReactDOM.createPortal(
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
          // 부모 스크롤 영향 완전 차단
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
              src={getPhotoUrl(photo.filename)}
              alt={photo.title || photo.originalFilename}
              className="modal-image"
            />
          </div>
          
          <div className="modal-info">
            <h3 className="modal-title">
              {photo.title || photo.originalFilename}
            </h3>
            
            <div className="modal-details">
              {photo.hasLocation && photo.locationAddress && (
                <div className="detail-item">
                  <span className="detail-icon">📍</span>
                  <span className="detail-text">{photo.locationAddress}</span>
                </div>
              )}
              
              <div className="detail-item">
                <span className="detail-icon">📅</span>
                <span className="detail-text">
                  {new Date(photo.takenAt || photo.createdAt).toLocaleString()}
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
        
        {/* 플로팅 댓글 버튼 - 모달 컨테이너 레벨로 이동 */}
        <button 
          className="floating-comment-btn"
          onClick={toggleCommentForm}
          title={isCommentFormOpen ? "댓글 입력 닫기" : "댓글 작성"}
        >
          <FaComment />
        </button>

        {/* 토글 가능한 댓글 입력창 */}
        {isCommentFormOpen && <CommentForm />}
      </div>,
      modalContainer
    );
  };



  if (albumsLoading || photosLoading) {
    return (
      <div className="album-detail-page">
        <div className="loading-container">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>앨범을 로딩 중...</p>
          </div>
        </div>
      </div>
    );
  }

  if (albumsError || photosError) {
    return (
      <div className="album-detail-page">
        <div className="error-container">
          <h2>오류가 발생했습니다</h2>
          <p>{albumsError?.message || photosError?.message}</p>
          <Link to="/albums" className="back-link">앨범 목록으로 돌아가기</Link>
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="album-detail-page">
        <div className="error-container">
          <h2>앨범을 찾을 수 없습니다</h2>
          <Link to="/albums" className="back-link">앨범 목록으로 돌아가기</Link>
        </div>
      </div>
    );
  }

  const getPhotoUrl = (filename: string) => `${config.apiUrl}/photos/${filename}`;
  const photosWithLocation = photos.filter(photo => photo.hasLocation);

  return (
    <div className="album-detail-page">
      <div className="album-detail-container">
        {/* 앨범 헤더 */}
        <div className="album-header">
          <div className="header-content">
            <h1><span className="album-icon">📚</span> {album.title}</h1>
            {album.description && <p>{album.description}</p>}
          </div>
        </div>

        <div className="album-toolbar">
          <div className="toolbar-content">
            <div className="album-stats">
              <span>📸 {photos.length}개의 사진</span>
            </div>
            <div className="album-actions">
              <Link to="/albums" className="back-button">
                ← 앨범 목록
              </Link>
              {photosWithLocation.length > 0 && (
                <Link 
                  to={`/map?albumId=${album.id}`}
                  className="map-button"
                  title="지도에서 보기"
                >
                  🗺️ 지도 보기
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 사진 표시 */}
        {photos.length > 0 ? (
          <div className="photos-content">
            <div className="timeline-view">
              {sortedDates.map(date => (
                <div key={date} className="date-section">
                  <div className="date-header">
                    <h3>{date}</h3>
                    <span className="photo-count">
                      {photosByDate[date].length}개의 사진
                    </span>
                  </div>
                  
                  <div className="photos-grid">
                    {photosByDate[date].map(photo => (
                                             <div 
                         key={photo.id} 
                         className="photo-item"
                         onClick={() => handlePhotoClick(photo)}
                       >
                        <img
                          src={getPhotoUrl(photo.filename)}
                          alt={photo.title || photo.originalFilename}
                          loading="lazy"
                          className="photo-thumbnail"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = '/placeholder-image.jpg';
                            target.onerror = null;
                          }}
                        />
                        <div className="photo-overlay">
                          {photo.title && <div className="photo-title">{photo.title}</div>}
                          {photo.hasLocation && <div className="photo-location">📍</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📸</div>
            <h2>아직 사진이 없습니다</h2>
            <p>새로운 사진을 추가해보세요!</p>
          </div>
        )}

         {/* Portal을 사용한 모달 */}
         {selectedPhoto && <PhotoModal photo={selectedPhoto} />}
       </div>
       
       {/* 플로팅 버튼을 Portal로 body에 직접 렌더링 */}
       {!selectedPhoto && ReactDOM.createPortal(
         <Link to={`/albums/${albumId}/upload`} className="unified-fab">
           <FaPlus size={20} />
         </Link>,
         document.body
       )}
     </div>
   );
 };

export default AlbumDetailPage; 