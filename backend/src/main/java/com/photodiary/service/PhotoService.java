package com.photodiary.service;

import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifSubIFDDirectory;
import com.drew.metadata.exif.GpsDirectory;
import com.drew.metadata.jpeg.JpegDirectory;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.photodiary.dto.PhotoDTO;
import com.photodiary.dto.PhotoMetadataInput;
import com.photodiary.dto.PhotoUploadResult;
import com.photodiary.entity.Album;
import com.photodiary.entity.Photo;
import com.photodiary.entity.User;
import com.photodiary.repository.AlbumRepository;
import com.photodiary.repository.PhotoRepository;
import com.photodiary.repository.UserRepository;
import com.photodiary.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PhotoService {

    private final PhotoRepository photoRepository;
    private final AlbumRepository albumRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    public PhotoUploadResult uploadPhoto(MultipartFile file, String albumId, PhotoMetadataInput metadata) {
        try {
            // Get current user
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                return PhotoUploadResult.builder()
                    .success(false)
                    .message("User not authenticated")
                    .build();
            }

            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

            // Find album
            Album album = albumRepository.findById(Long.parseLong(albumId))
                .orElseThrow(() -> new RuntimeException("Album not found"));

            // Create upload directory if it doesn't exist
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            // Generate unique filename
            String originalFilename = file.getOriginalFilename();
            String filename = UUID.randomUUID().toString() + 
                (originalFilename != null ? originalFilename.substring(originalFilename.lastIndexOf(".")) : "");

            // Save file
            Path filePath = uploadPath.resolve(filename);
            Files.copy(file.getInputStream(), filePath);

            // Extract EXIF metadata
            Metadata imageMetadata = ImageMetadataReader.readMetadata(filePath.toFile());
            
            // Get GPS data from EXIF
            GpsDirectory gpsDirectory = imageMetadata.getFirstDirectoryOfType(GpsDirectory.class);
            boolean hasLocation = false;
            Double latitude = null;
            Double longitude = null;
            Double altitude = null;

            // First try to get location from metadata input
            if (metadata != null && metadata.getLatitude() != null && metadata.getLongitude() != null) {
                latitude = metadata.getLatitude().doubleValue();
                longitude = metadata.getLongitude().doubleValue();
                hasLocation = true;
            }
            // If no location in metadata input, try EXIF
            else if (gpsDirectory != null) {
                try {
                    if (gpsDirectory.containsTag(GpsDirectory.TAG_LATITUDE) && 
                        gpsDirectory.containsTag(GpsDirectory.TAG_LONGITUDE)) {
                        latitude = gpsDirectory.getGeoLocation().getLatitude();
                        longitude = gpsDirectory.getGeoLocation().getLongitude();
                        hasLocation = true;
                    }
                    if (gpsDirectory.containsTag(GpsDirectory.TAG_ALTITUDE)) {
                        altitude = gpsDirectory.getDoubleObject(GpsDirectory.TAG_ALTITUDE);
                    }
                } catch (Exception e) {
                    log.warn("Error reading GPS data from EXIF", e);
                }
            }

            // Get camera info and other EXIF data
            ExifSubIFDDirectory exifDirectory = imageMetadata.getFirstDirectoryOfType(ExifSubIFDDirectory.class);
            String cameraMake = null;
            String cameraModel = null;
            String lensInfo = null;
            Integer isoSpeed = null;
            BigDecimal aperture = null;
            String shutterSpeed = null;
            BigDecimal focalLength = null;
            LocalDateTime takenAt = null;

            // First try to get taken date from metadata input
            if (metadata != null && metadata.getTakenAt() != null) {
                takenAt = metadata.getTakenAt();
            }
            // If no taken date in metadata input, try EXIF
            else if (exifDirectory != null) {
                try {
                    cameraMake = exifDirectory.getString(ExifSubIFDDirectory.TAG_MAKE);
                    cameraModel = exifDirectory.getString(ExifSubIFDDirectory.TAG_MODEL);
                    lensInfo = exifDirectory.getString(ExifSubIFDDirectory.TAG_LENS_MAKE);
                    isoSpeed = exifDirectory.getInteger(ExifSubIFDDirectory.TAG_ISO_EQUIVALENT);
                    
                    Double apertureValue = exifDirectory.getDoubleObject(ExifSubIFDDirectory.TAG_FNUMBER);
                    if (apertureValue != null) {
                        aperture = BigDecimal.valueOf(apertureValue);
                    }
                    
                    Double shutterSpeedValue = exifDirectory.getDoubleObject(ExifSubIFDDirectory.TAG_EXPOSURE_TIME);
                    if (shutterSpeedValue != null) {
                        shutterSpeed = "1/" + Math.round(1 / shutterSpeedValue);
                    }
                    
                    Double focalLengthValue = exifDirectory.getDoubleObject(ExifSubIFDDirectory.TAG_FOCAL_LENGTH);
                    if (focalLengthValue != null) {
                        focalLength = BigDecimal.valueOf(focalLengthValue);
                    }

                    Date dateTime = exifDirectory.getDate(ExifSubIFDDirectory.TAG_DATETIME_ORIGINAL);
                    if (dateTime != null) {
                        takenAt = LocalDateTime.ofInstant(dateTime.toInstant(), ZoneId.systemDefault());
                    }
                } catch (Exception e) {
                    log.warn("Error reading EXIF data", e);
                }
            }

            // Get image dimensions
            JpegDirectory jpegDirectory = imageMetadata.getFirstDirectoryOfType(JpegDirectory.class);
            Integer width = null;
            Integer height = null;

            if (jpegDirectory != null) {
                try {
                    width = jpegDirectory.getImageWidth();
                    height = jpegDirectory.getImageHeight();
                } catch (Exception e) {
                    log.warn("Error reading image dimensions", e);
                }
            }

            // Create photo entity
            Photo photo = Photo.builder()
                .album(album)
                .user(user)
                .filename(filename)
                .originalFilename(originalFilename != null ? originalFilename : filename)
                .filePath(filePath.toString())
                .fileSize(file.getSize())
                .mimeType(file.getContentType())
                .title(metadata.getTitle())
                .description(metadata.getDescription())
                .tags(metadata.getTags())
                .width(width)
                .height(height)
                .takenAt(takenAt)
                .cameraMake(cameraMake)
                .cameraModel(cameraModel)
                .lensInfo(lensInfo)
                .isoSpeed(isoSpeed)
                .aperture(aperture)
                .shutterSpeed(shutterSpeed)
                .focalLength(focalLength)
                .latitude(latitude != null ? BigDecimal.valueOf(latitude) : null)
                .longitude(longitude != null ? BigDecimal.valueOf(longitude) : null)
                .altitude(altitude != null ? BigDecimal.valueOf(altitude) : null)
                .locationAddress(metadata.getLocationAddress())
                .build();

            // Save photo to database
            photo = photoRepository.save(photo);

            // Convert to DTO
            PhotoDTO photoDTO = PhotoDTO.builder()
                .id(photo.getId())
                .albumId(photo.getAlbum().getId())
                .userId(photo.getUser().getId())
                .filename(photo.getFilename())
                .originalFilename(photo.getOriginalFilename())
                .filePath(photo.getFilePath())
                .fileSize(photo.getFileSize())
                .mimeType(photo.getMimeType())
                .title(photo.getTitle())
                .description(photo.getDescription())
                .tags(photo.getTags())
                .width(photo.getWidth())
                .height(photo.getHeight())
                .takenAt(photo.getTakenAt())
                .cameraMake(photo.getCameraMake())
                .cameraModel(photo.getCameraModel())
                .lensInfo(photo.getLensInfo())
                .isoSpeed(photo.getIsoSpeed())
                .aperture(photo.getAperture())
                .shutterSpeed(photo.getShutterSpeed())
                .focalLength(photo.getFocalLength())
                .latitude(photo.getLatitude())
                .longitude(photo.getLongitude())
                .altitude(photo.getAltitude())
                .locationAddress(photo.getLocationAddress())
                .hasLocation(photo.hasLocation())
                .createdAt(photo.getCreatedAt())
                .updatedAt(photo.getUpdatedAt())
                .build();

            return PhotoUploadResult.builder()
                .success(true)
                .photo(photoDTO)
                .build();

        } catch (IOException e) {
            log.error("Failed to upload photo", e);
            return PhotoUploadResult.builder()
                .success(false)
                .message("Failed to upload photo: " + e.getMessage())
                .build();
        } catch (Exception e) {
            log.error("Error uploading photo", e);
            return PhotoUploadResult.builder()
                .success(false)
                .message("Error uploading photo: " + e.getMessage())
                .build();
        }
    }
} 