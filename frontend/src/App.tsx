import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ApolloProvider } from '@apollo/client';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ko } from 'date-fns/locale';
import { apolloClient } from './apollo/client';
import { AuthProvider } from './contexts/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { PhotoUploadPage } from './pages/PhotoUploadPage';
import { MapPage } from './pages/MapPage';
import AlbumsPage from './pages/AlbumsPage';
import AlbumDetailPage from './pages/AlbumDetailPage';
import { CreateAlbumPage } from './pages/CreateAlbumPage';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import './App.css';

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ko}>
        <AuthProvider>
          <Router>
            <div className="App">
              <Navbar />
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/albums"
                  element={
                    <ProtectedRoute>
                      <AlbumsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/albums/create"
                  element={
                    <ProtectedRoute>
                      <CreateAlbumPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/albums/:albumId"
                  element={
                    <ProtectedRoute>
                      <AlbumDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/albums/:albumId/upload"
                  element={
                    <ProtectedRoute>
                      <PhotoUploadPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/map"
                  element={
                    <ProtectedRoute>
                      <MapPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </div>
          </Router>
        </AuthProvider>
      </LocalizationProvider>
    </ApolloProvider>
  );
}

export default App; 