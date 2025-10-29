import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Navbar.css';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return null;
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/dashboard" className="navbar-brand">
          <span className="brand-icon">📸</span>
          <span className="brand-text">Photo Diary</span>
        </Link>

        <div className="nav-links">
          <Link to="/dashboard" className="nav-link">
            <span className="nav-icon">🏠</span>
            <span className="nav-text">홈</span>
          </Link>
          <Link to="/albums" className="nav-link">
            <span className="nav-icon">📚</span>
            <span className="nav-text">앨범</span>
          </Link>
          <Link to="/map" className="nav-link">
            <span className="nav-icon">🗺️</span>
            <span className="nav-text">지도</span>
          </Link>
        </div>

        <div className="user-menu">
          <div 
            className="user-profile"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <div className="user-info">
              <div className="user-avatar">
                <span className="avatar-text">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="username">{user.username}</span>
            </div>
          </div>

          {showDropdown && (
            <div className="dropdown-menu">
              <button onClick={handleLogout} className="dropdown-item">
                <span className="item-icon">🚪</span>
                <span className="item-text">로그아웃</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}; 