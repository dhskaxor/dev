package com.photodiary.resolver;

import com.photodiary.entity.Photo;
import com.photodiary.entity.Comment;
import com.photodiary.entity.User;
import com.photodiary.repository.PhotoRepository;
import com.photodiary.repository.UserRepository;
import com.photodiary.security.UserPrincipal;
import com.photodiary.service.PhotoService;
import com.photodiary.dto.PhotoFilterInput;
import com.photodiary.dto.UpdatePhotoInput;
import com.photodiary.dto.PhotoUploadResult;
import com.photodiary.dto.PhotoMetadataInput;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Controller
@RequiredArgsConstructor
@Slf4j
public class PhotoResolver {

    private final PhotoRepository photoRepository;
    private final PhotoService photoService;
    private final UserRepository userRepository;

    @QueryMapping
    public List<Photo> userPhotos() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            return photoRepository.findByUserId(userPrincipal.getId());
        }
        throw new RuntimeException("User not authenticated");
    }

    @QueryMapping
    public List<Photo> photos(@Argument PhotoFilterInput filter, @Argument Integer limit, @Argument Integer offset) {
        // For now, return all photos (can be enhanced with filtering)
        if (limit == null) limit = 20;
        if (offset == null) offset = 0;
        
        return photoRepository.findAll().stream()
                .skip(offset)
                .limit(limit)
                .toList();
    }

    @QueryMapping
    public Optional<Photo> photo(@Argument Long id) {
        return photoRepository.findById(id);
    }

    @QueryMapping
    public List<Photo> photosByAlbum(@Argument Long albumId) {
        return photoRepository.findByAlbumIdOrderByTakenAtDesc(albumId);
    }

    @QueryMapping
    public List<Photo> photosByDate(@Argument Long userId, @Argument LocalDateTime date) {
        return photoRepository.findByUserIdAndTakenAtDate(userId, date);
    }

    @QueryMapping
    public List<Photo> photosWithLocation(@Argument Long userId) {
        return photoRepository.findPhotosWithLocationByUserId(userId);
    }

    @QueryMapping
    public List<Photo> recentPhotos(@Argument Long userId, @Argument Integer days) {
        return photoRepository.findRecentPhotosByUserId(userId);
    }

    @MutationMapping
    public PhotoUploadResult uploadPhoto(@Argument MultipartFile file, @Argument String albumId, @Argument PhotoMetadataInput metadata) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        
        log.info("Upload request received - Authentication: {}", authentication);
        log.info("Authentication principal: {}", authentication != null ? authentication.getPrincipal() : "null");
        log.info("Authentication details: {}", authentication != null ? authentication.getDetails() : "null");
        log.info("Album ID: {}", albumId);
        
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            try {
                return photoService.uploadPhoto(file, albumId, metadata != null ? metadata : new PhotoMetadataInput());
            } catch (Exception e) {
                log.error("Error uploading photo: {}", e.getMessage());
                return PhotoUploadResult.builder()
                        .success(false)
                        .message("Failed to upload photo: " + e.getMessage())
                        .build();
            }
        }
        
        log.error("Authentication failed - User not authenticated");
        throw new RuntimeException("User not authenticated");
    }

    @MutationMapping
    public Photo updatePhoto(@Argument Long id, @Argument UpdatePhotoInput input) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            
            Photo photo = photoRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Photo not found"));
            
            if (!photo.getUser().getId().equals(userPrincipal.getId())) {
                throw new RuntimeException("User doesn't have access to this photo");
            }
            
            if (input.getTitle() != null) {
                photo.setTitle(input.getTitle());
            }
            if (input.getDescription() != null) {
                photo.setDescription(input.getDescription());
            }
            if (input.getTags() != null) {
                photo.setTags(input.getTags());
            }
            
            return photoRepository.save(photo);
        }
        throw new RuntimeException("User not authenticated");
    }

    @MutationMapping
    public Boolean deletePhoto(@Argument Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            try {
                Photo photo = photoRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Photo not found"));

                // Delete the photo file and record
                photoRepository.delete(photo);
                return true;
            } catch (Exception e) {
                log.error("Error deleting photo: {}", e.getMessage());
                return false;
            }
        }
        throw new RuntimeException("User not authenticated");
    }

    @SchemaMapping
    public List<Comment> comments(Photo photo) {
        // TODO: Implement when CommentRepository is available
        return List.of();
    }

    @SchemaMapping
    public Boolean hasLocation(Photo photo) {
        return photo.hasLocation();
    }

    @SchemaMapping
    public String fileSize(Photo photo) {
        // Convert Long to String for GraphQL
        return photo.getFileSize() != null ? photo.getFileSize().toString() : null;
    }
} 