import React, { useState } from 'react';
import { useMutation } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { CREATE_ALBUM_MUTATION, GET_MY_ALBUMS_QUERY } from '../graphql/queries';
import './CreateAlbumPage.css';

export const CreateAlbumPage: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [createAlbum, { loading }] = useMutation(CREATE_ALBUM_MUTATION, {
    onCompleted: (data) => {
      if (data.createAlbum) {
        navigate(`/albums/${data.createAlbum.id}`);
      }
    },
    onError: (error) => {
      setError(error.message);
    },
    refetchQueries: [{ query: GET_MY_ALBUMS_QUERY }],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('앨범 제목을 입력해주세요.');
      return;
    }

    try {
      await createAlbum({
        variables: {
          input: {
            title: title.trim(),
            description: description.trim(),
            isPublic
          }
        }
      });
    } catch (err) {
      console.error('앨범 생성 중 오류:', err);
    }
  };

  return (
    <div className="create-album-page">
      <div className="create-album-container">
        <h1>새 앨범 만들기</h1>
        <form onSubmit={handleSubmit} className="create-album-form">
          {error && <div className="error-message">{error}</div>}
          
          <div className="form-group">
            <label htmlFor="title">앨범 제목</label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="앨범 제목을 입력하세요"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">설명</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="앨범에 대한 설명을 입력하세요"
              rows={4}
            />
          </div>

          <div className="form-group checkbox">
            <label>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              공개 앨범으로 설정
            </label>
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => navigate('/albums')} className="cancel-button">
              취소
            </button>
            <button type="submit" disabled={loading} className="submit-button">
              {loading ? '생성 중...' : '앨범 만들기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}; 