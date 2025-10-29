package com.photodiary.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class PhotoDTO {
    private Long id;
    private Long albumId;
    private Long userId;
    private String filename;
    private String originalFilename;
    private String filePath;
    private Long fileSize;
    private String mimeType;
    private Integer width;
    private Integer height;
    
    // EXIF metadata
    private LocalDateTime takenAt;
    private String cameraMake;
    private String cameraModel;
    private String lensInfo;
    private Integer isoSpeed;
    private BigDecimal aperture;
    private String shutterSpeed;
    private BigDecimal focalLength;
    
    // Location data
    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal altitude;
    private String locationAddress;
    private boolean hasLocation;
    
    // User content
    private String title;
    private String description;
    private String[] tags;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
} 