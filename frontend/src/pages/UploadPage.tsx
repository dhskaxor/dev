import React, { useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  CircularProgress,
  Grid,
} from '@mui/material';
import { PhotoMetadata, readExifData, uploadPhoto } from '../services/uploadService';
import LocationPicker from '../components/LocationPicker';

interface UploadPageProps {}

const UploadPage: React.FC<UploadPageProps> = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [metadata, setMetadata] = useState<PhotoMetadata>({
    title: '',
    description: '',
    tags: [],
    locationAddress: '',
  });

  // Function to get filename without extension
  const getFilenameWithoutExtension = (filename: string) => {
    return filename.replace(/\.[^/.]+$/, '');
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      setFile(selectedFile);
      
      // Set the title to the filename without extension
      const defaultTitle = getFilenameWithoutExtension(selectedFile.name);
      
      // Create preview URL
      const previewUrl = URL.createObjectURL(selectedFile);
      setPreview(previewUrl);

      try {
        // Read EXIF data
        const exifData = await readExifData(selectedFile);
        
        setMetadata(prev => ({
          ...prev,
          title: defaultTitle, // Set default title from filename
          takenAt: exifData.takenAt,
          latitude: exifData.latitude,
          longitude: exifData.longitude,
        }));
      } catch (error) {
        console.error('Error reading EXIF data:', error);
        // Still set the title even if EXIF reading fails
        setMetadata(prev => ({
          ...prev,
          title: defaultTitle,
        }));
      }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png']
    },
    multiple: false
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !albumId) return;

    setLoading(true);
    try {
      const response = await uploadPhoto(file, albumId, metadata);
      if (response.success) {
        navigate(`/albums/${albumId}`);
      } else {
        alert(response.message || '업로드 실패');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('업로드 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleLocationSelect = (location: { lat: number; lng: number; address: string }) => {
    setMetadata(prev => ({
      ...prev,
      latitude: location.lat,
      longitude: location.lng,
      locationAddress: location.address
    }));
  };

  return (
    <Box sx={{ p: 3, maxWidth: 800, margin: '0 auto' }}>
      <Typography variant="h4" gutterBottom>
        사진 업로드
      </Typography>

      <form onSubmit={handleSubmit}>
        <Paper
          {...getRootProps()}
          sx={{
            p: 3,
            mb: 3,
            border: '2px dashed #ccc',
            borderRadius: 2,
            cursor: 'pointer',
            bgcolor: isDragActive ? 'action.hover' : 'background.paper',
          }}
        >
          <input {...getInputProps()} />
          {preview ? (
            <Box sx={{ textAlign: 'center' }}>
              <img
                src={preview}
                alt="Preview"
                style={{ maxWidth: '100%', maxHeight: 300, objectFit: 'contain' }}
              />
            </Box>
          ) : (
            <Typography textAlign="center">
              {isDragActive
                ? '여기에 사진을 놓으세요'
                : '사진을 드래그하거나 클릭하여 선택하세요'}
            </Typography>
          )}
        </Paper>

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="제목"
              value={metadata.title}
              onChange={(e) => setMetadata(prev => ({ ...prev, title: e.target.value }))}
            />
          </Grid>
          
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="설명"
              multiline
              rows={3}
              value={metadata.description}
              onChange={(e) => setMetadata(prev => ({ ...prev, description: e.target.value }))}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="태그 (쉼표로 구분)"
              value={metadata.tags?.join(', ') || ''}
              onChange={(e) => setMetadata(prev => ({
                ...prev,
                tags: e.target.value.split(',').map(tag => tag.trim()).filter(Boolean)
              }))}
            />
          </Grid>

          <Grid item xs={12}>
            <LocationPicker
              onLocationSelect={handleLocationSelect}
              initialLocation={
                metadata.latitude && metadata.longitude
                  ? {
                      lat: metadata.latitude,
                      lng: metadata.longitude,
                      address: metadata.locationAddress || ''
                    }
                  : undefined
              }
            />
          </Grid>

          <Grid item xs={12}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={!file || loading}
              fullWidth
            >
              {loading ? <CircularProgress size={24} /> : '업로드'}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};

export default UploadPage; 