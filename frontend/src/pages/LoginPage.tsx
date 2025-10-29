import React, { useState } from 'react';
import { useMutation } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { LOGIN_MUTATION } from '../graphql/queries';
import { useAuth } from '../contexts/AuthContext';
import './LoginPage.css';
import { Link } from 'react-router-dom';

export const LoginPage: React.FC = () => {
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const [loginMutation, { loading }] = useMutation(LOGIN_MUTATION, {
    onCompleted: (data) => {
      if (data.login?.token && data.login?.user) {
        console.log('Login successful:', data.login);
        login(data.login.token, data.login.user);
        navigate('/dashboard');
      } else {
        console.error('Login response missing token or user:', data);
        setError('로그인 응답이 올바르지 않습니다. 관리자에게 문의해주세요.');
      }
    },
    onError: (error) => {
      console.error('Login error:', error);
      console.error('Network error:', error.networkError);
      console.error('GraphQL errors:', error.graphQLErrors);
      
      if (error.networkError) {
        setError('서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.');
      } else if (error.graphQLErrors?.length > 0) {
        const graphQLError = error.graphQLErrors[0];
        if (graphQLError.extensions?.classification === 'UNAUTHORIZED') {
          setError('이메일/사용자 이름 또는 비밀번호가 올바르지 않습니다.');
        } else {
          setError(`로그인 오류: ${graphQLError.message}`);
        }
      } else {
        setError('알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
      }
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!emailOrUsername.trim() || !password.trim()) {
      setError('이메일/사용자 이름과 비밀번호를 모두 입력해주세요.');
      return;
    }
    
    try {
      console.log('Attempting login with:', emailOrUsername);
      await loginMutation({
        variables: {
          input: {
            emailOrUsername,
            password,
          },
        },
      });
    } catch (err) {
      console.error('Login submission error:', err);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <h1>로그인</h1>
        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="error-message">{error}</div>}
          <div className="form-group">
            <label htmlFor="emailOrUsername">이메일 또는 사용자 이름</label>
            <input
              type="text"
              id="emailOrUsername"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              required
              placeholder="이메일 또는 사용자 이름 입력"
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">비밀번호</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="비밀번호를 입력하세요"
              autoComplete="current-password"
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? '로그인 중...' : '로그인'}
          </button>
          <div className="register-link">
            <p>계정이 없으신가요? <Link to="/register">회원가입</Link></p>
          </div>
        </form>
      </div>
    </div>
  );
}; 