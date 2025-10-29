import React, { useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  CircularProgress,
  Grid,
  Alert,
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { useDropzone } from 'react-dropzone';
import { readExifData, uploadPhoto, type PhotoMetadata } from '../services/uploadService';
import LocationPicker from '../components/LocationPicker';

interface FileWithPreview {
  file: File;
  preview: string;
  exifData?: {
    takenAt?: Date;
    latitude?: number;
    longitude?: number;
    cameraMake?: string;
    cameraModel?: string;
  };
  metadata: PhotoMetadata;
  id: string;
}

interface UploadState {
  files: FileWithPreview[];
  currentFileIndex: number;
  isLoading: boolean;
  error: string | null;
  step: 'select' | 'preview' | 'uploading';
}

export const PhotoUploadPage: React.FC = () => {
  const navigate = useNavigate();
  const { albumId } = useParams<{ albumId: string }>();
  const [state, setState] = useState<UploadState>({
    files: [],
    currentFileIndex: 0,
    isLoading: false,
    error: null,
    step: 'select'
  });

  // 컴포넌트 언마운트 시 정리
  React.useEffect(() => {
    return () => {
      // 모든 미리보기 URL 정리
      state.files.forEach(fileWithPreview => {
        URL.revokeObjectURL(fileWithPreview.preview);
      });
    };
  }, []); // 빈 의존성 배열로 변경

  const getFilenameWithoutExtension = (filename: string) => {
    return filename.replace(/\.[^/.]+$/, '');
  };

  const getCurrentFile = useCallback(() => {
    const currentFile = state.files[state.currentFileIndex];
    if (currentFile) {
      console.log('Getting current file:', currentFile.id);
      console.log('Current file preview URL:', currentFile.preview);
    }
    return currentFile;
  }, [state.files, state.currentFileIndex]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    setState(prev => {
      // 기존 미리보기 URL 정리
      prev.files.forEach(fileWithPreview => {
        URL.revokeObjectURL(fileWithPreview.preview);
      });

      return {
        ...prev,
        isLoading: true,
        error: null,
        step: 'preview'
      };
    });

    try {
      const filesWithPreviews: FileWithPreview[] = [];

      for (const file of acceptedFiles) {
        const preview = URL.createObjectURL(file);
        const defaultTitle = getFilenameWithoutExtension(file.name);
        const currentTime = new Date();

        let exifData;
        try {
          exifData = await readExifData(file);
        } catch (error) {
          console.error('EXIF 읽기 오류:', error);
          exifData = undefined;
        }

        filesWithPreviews.push({
          file,
          preview,
          exifData,
          metadata: {
            title: defaultTitle,
            description: defaultTitle,
            takenAt: exifData?.takenAt || currentTime,
            latitude: exifData?.latitude,
            longitude: exifData?.longitude
          },
          id: `${file.name}-${Date.now()}-${Math.random()}`
        });
      }

      setState(prev => ({
        ...prev,
        files: filesWithPreviews,
        currentFileIndex: 0,
        isLoading: false
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: '사진 정보를 읽는 중 오류가 발생했습니다.'
      }));
    }
  }, []);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    },
    multiple: true,
    maxFiles: 10,
    onDropRejected: (rejectedFiles) => {
      setState(prev => ({
        ...prev,
        error: '지원하지 않는 파일 형식입니다. JPEG, JPG, PNG 파일만 업로드 가능합니다.'
      }));
    }
  });

  const handleMetadataChange = (field: keyof PhotoMetadata, value: any) => {
    const currentFile = getCurrentFile();
    if (!currentFile) return;

    console.log('Metadata changed:', field, value);
    console.log('Current file before metadata update:', currentFile);

    setState(prev => {
      const updatedFiles = prev.files.map((file, index) => 
        index === prev.currentFileIndex 
          ? { ...file, metadata: { ...file.metadata, [field]: value } }
          : file
      );
      
      console.log('Updated files after metadata change:', updatedFiles);
      return {
        ...prev,
        files: updatedFiles
      };
    });
  };

  const handleLocationSelect = useCallback((location: { lat: number; lng: number; address: string }) => {
    console.log('Location changed:', location);
    
    setState(prev => {
      const currentFile = prev.files[prev.currentFileIndex];
      if (!currentFile) {
        console.log('No current file found');
        return prev;
      }

      console.log('Current file before update:', currentFile);
      console.log('Current file metadata before update:', currentFile.metadata);
      console.log('Current file preview URL before update:', currentFile.preview);

      const updatedFiles = prev.files.map((file, index) => 
        index === prev.currentFileIndex 
          ? { 
              ...file, 
              metadata: { 
                ...file.metadata, 
                latitude: location.lat, 
                longitude: location.lng, 
                locationAddress: location.address 
              } 
            }
          : file
      );
      
      const updatedCurrentFile = updatedFiles[prev.currentFileIndex];
      console.log('Updated current file:', updatedCurrentFile);
      console.log('Updated current file metadata:', updatedCurrentFile.metadata);
      console.log('Updated current file preview URL:', updatedCurrentFile.preview);
      
      return {
        ...prev,
        files: updatedFiles
      };
    });
  }, []);

  const handleFileChange = (direction: 'prev' | 'next') => {
    setState(prev => {
      const newIndex = direction === 'next' 
        ? Math.min(prev.currentFileIndex + 1, prev.files.length - 1)
        : Math.max(prev.currentFileIndex - 1, 0);
      
      const newCurrentFile = prev.files[newIndex];
      console.log('File changed to index:', newIndex);
      console.log('New current file:', newCurrentFile);
      console.log('New current file metadata:', newCurrentFile?.metadata);
      console.log('New current file preview URL:', newCurrentFile?.preview);
      
      return {
        ...prev,
        currentFileIndex: newIndex
      };
    });
  };

  const handleUpload = async () => {
    if (state.files.length === 0 || !albumId) return;

    setState(prev => ({ ...prev, isLoading: true, step: 'uploading' }));

    try {
      for (let i = 0; i < state.files.length; i++) {
        const fileWithPreview = state.files[i];
        const response = await uploadPhoto(fileWithPreview.file, albumId, fileWithPreview.metadata);
        if (!response.success) {
          throw new Error(response.message || '업로드 실패');
        }
      }
      navigate(`/albums/${albumId}`);
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : '업로드 중 오류가 발생했습니다.'
      }));
    }
  };

  const renderStep = () => {
    switch (state.step) {
      case 'select':
        return (
          <Paper
            {...getRootProps()}
            sx={{
              p: 2,
              textAlign: 'center',
              cursor: 'pointer',
              backgroundColor: '#f8f9fa',
              border: '2px dashed #dee2e6',
              borderRadius: 2,
              transition: 'all 0.2s ease',
              '&:hover': {
                backgroundColor: '#e9ecef',
                borderColor: '#adb5bd'
              }
            }}
          >
            <input {...getInputProps()} />
            <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 500, color: '#495057' }}>
              사진을 드래그하거나 클릭하여 선택하세요
            </Typography>
            <Typography variant="body2" sx={{ color: '#6c757d', fontSize: '0.875rem' }}>
              여러 장의 JPEG, JPG, PNG 파일을 선택할 수 있습니다
            </Typography>
          </Paper>
        );

      case 'preview':
      case 'uploading':
        const currentFile = getCurrentFile();
        if (!currentFile) return null;

        console.log('Rendering current file:', currentFile);
        console.log('Current file metadata in render:', currentFile.metadata);
        console.log('Current file index:', state.currentFileIndex);
        console.log('Total files:', state.files.length);
        console.log('Current file preview URL in render:', currentFile.preview);

        return (
          <Box>
            {state.error && (
              <Alert severity="error" sx={{ mb: 1, borderRadius: 1 }}>
                {state.error}
              </Alert>
            )}

            {/* 파일 네비게이션 */}
            {state.files.length > 1 && (
              <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Button
                  variant="outlined"
                  onClick={() => handleFileChange('prev')}
                  disabled={state.currentFileIndex === 0}
                  size="small"
                >
                  이전
                </Button>
                <Typography variant="body2" color="textSecondary">
                  {state.currentFileIndex + 1} / {state.files.length}
                </Typography>
                <Button
                  variant="outlined"
                  onClick={() => handleFileChange('next')}
                  disabled={state.currentFileIndex === state.files.length - 1}
                  size="small"
                >
                  다음
                </Button>
              </Box>
            )}

            <Grid container spacing={1.5}>
              <Grid item xs={12} md={6}>
                <Box sx={{ 
                  borderRadius: 2, 
                  overflow: 'hidden', 
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  border: '1px solid #e9ecef'
                }}>
                  <img
                    src={currentFile.preview}
                    alt="Preview"
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxHeight: '400px',
                      objectFit: 'contain',
                      display: 'block'
                    }}
                  />
                </Box>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box sx={{ 
                  p: 1.5, 
                  backgroundColor: '#f8f9fa', 
                  borderRadius: 2, 
                  border: '1px solid #e9ecef',
                  mb: 1
                }}>
                  <Typography variant="subtitle1" sx={{ mb: 0.75, fontWeight: 600, color: '#495057' }}>
                    기본 정보
                  </Typography>
                  
                  <Box sx={{ mb: 1 }}>
                    <TextField
                      fullWidth
                      label="제목"
                      value={currentFile.metadata.title || ''}
                      onChange={(e) => handleMetadataChange('title', e.target.value)}
                      disabled={state.step === 'uploading'}
                      size="small"
                    />
                  </Box>

                  <Box sx={{ mb: 1 }}>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      label="설명"
                      value={currentFile.metadata.description || ''}
                      onChange={(e) => handleMetadataChange('description', e.target.value)}
                      disabled={state.step === 'uploading'}
                      size="small"
                    />
                  </Box>

                  <Box sx={{ mb: 1 }}>
                    <LocalizationProvider dateAdapter={AdapterDateFns}>
                      <DateTimePicker
                        label="촬영 시간"
                        value={currentFile.metadata.takenAt || null}
                        onChange={(date) => handleMetadataChange('takenAt', date)}
                        disabled={state.step === 'uploading'}
                        sx={{ width: '100%' }}
                        slotProps={{
                          textField: { size: 'small' }
                        }}
                      />
                    </LocalizationProvider>
                  </Box>
                </Box>

                <Box sx={{ 
                  p: 1.5, 
                  backgroundColor: '#f8f9fa', 
                  borderRadius: 2, 
                  border: '1px solid #e9ecef',
                  mb: 1
                }}>
                  <Typography variant="subtitle1" sx={{ mb: 0.75, fontWeight: 600, color: '#495057' }}>
                    위치 정보
                  </Typography>
                  <LocationPicker
                    initialLocation={currentFile.metadata.latitude && currentFile.metadata.longitude ? {
                      lat: currentFile.metadata.latitude,
                      lng: currentFile.metadata.longitude,
                      address: currentFile.metadata.locationAddress || ''
                    } : undefined}
                    onLocationSelect={handleLocationSelect}
                    disabled={state.step === 'uploading'}
                  />
                </Box>

                <Box sx={{ mt: 1 }}>
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    onClick={handleUpload}
                    disabled={state.isLoading || state.files.length === 0}
                    sx={{
                      py: 1.25,
                      borderRadius: 2,
                      fontWeight: 600,
                      textTransform: 'none',
                      fontSize: '1rem'
                    }}
                  >
                    {state.isLoading ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : (
                      `업로드 (${state.files.length}장)`
                    )}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Box>
        );
    }
  };

  return (
    <Box sx={{ 
      p: 1, 
      minHeight: '100vh',
      backgroundColor: 'white'
    }}>
      <Typography variant="h5" sx={{ mb: 1, fontWeight: 600, color: '#333' }}>
        사진 업로드
      </Typography>
      {renderStep()}
    </Box>
  );
}; 