package com.photodiary.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "photos")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Photo {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "album_id")
    private Album album;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @ToString.Exclude
    private User user;
    
    @Column(nullable = false)
    private String filename;
    
    @Column(name = "original_filename", nullable = false)
    private String originalFilename;
    
    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;
    
    @Column(name = "file_size", nullable = false)
    private Long fileSize;
    
    @Column(name = "mime_type", nullable = false, length = 100)
    private String mimeType;
    
    private Integer width;
    private Integer height;
    
    // EXIF metadata
    @Column(name = "taken_at")
    private LocalDateTime takenAt;
    
    @Column(name = "camera_make", length = 100)
    private String cameraMake;
    
    @Column(name = "camera_model", length = 100)
    private String cameraModel;
    
    @Column(name = "lens_info", length = 200)
    private String lensInfo;
    
    @Column(name = "iso_speed")
    private Integer isoSpeed;
    
    @Column(precision = 5, scale = 2)
    private BigDecimal aperture;
    
    @Column(name = "shutter_speed", length = 50)
    private String shutterSpeed;
    
    @Column(name = "focal_length", precision = 5, scale = 2)
    private BigDecimal focalLength;
    
    // Location data
    @Column(precision = 10, scale = 8)
    private BigDecimal latitude;
    
    @Column(precision = 11, scale = 8)
    private BigDecimal longitude;
    
    @Column(precision = 8, scale = 2)
    private BigDecimal altitude;
    
    @Column(name = "location_address", columnDefinition = "TEXT")
    private String locationAddress;
    
    // User content
    private String title;
    
    @Column(columnDefinition = "TEXT")
    private String description;
    
    @Column(name = "tags", columnDefinition = "JSON")
    private String[] tags;
    
    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    // Relationships
    @OneToMany(mappedBy = "photo", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Comment> comments = new ArrayList<>();
    
    // Helper method to check if photo has location data
    public boolean hasLocation() {
        return latitude != null && longitude != null;
    }
    
    // Helper method to get location point
    public String getLocationPoint() {
        if (hasLocation()) {
            return String.format("POINT(%f %f)", longitude.doubleValue(), latitude.doubleValue());
        }
        return null;
    }
} 