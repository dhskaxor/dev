package com.photodiary.resolver;

import com.photodiary.entity.Album;
import com.photodiary.entity.Photo;
import com.photodiary.entity.User;
import com.photodiary.repository.AlbumRepository;
import com.photodiary.repository.PhotoRepository;
import com.photodiary.security.UserPrincipal;
import com.photodiary.dto.CreateAlbumInput;
import com.photodiary.dto.UpdateAlbumInput;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;

import java.util.List;
import java.util.Optional;

@Controller
@RequiredArgsConstructor
@Slf4j
public class AlbumResolver {

    private final AlbumRepository albumRepository;
    private final PhotoRepository photoRepository;

    @QueryMapping
    public List<Album> albums(@Argument Long userId) {
        if (userId != null) {
            return albumRepository.findByUserIdOrderByCreatedAtDesc(userId);
        }
        
        // If no userId provided, return all albums (for now)
        return albumRepository.findAll();
    }

    @QueryMapping
    public Optional<Album> album(@Argument Long id) {
        return albumRepository.findById(id);
    }

    @QueryMapping
    public List<Album> myAlbums() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            return albumRepository.findByUserIdOrderByCreatedAtDesc(userPrincipal.getId());
        }
        return List.of();
    }

    @QueryMapping
    public List<Album> sharedAlbums() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            return albumRepository.findAlbumsByMembership(userPrincipal.getId());
        }
        return List.of();
    }

    @MutationMapping
    public Album createAlbum(@Argument CreateAlbumInput input) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            
            User user = new User();
            user.setId(userPrincipal.getId());
            
            Album album = Album.builder()
                    .title(input.getTitle())
                    .description(input.getDescription())
                    .isPublic(input.getIsPublic())
                    .user(user)
                    .build();
            
            return albumRepository.save(album);
        }
        throw new RuntimeException("User not authenticated");
    }

    @MutationMapping
    public Album updateAlbum(@Argument Long id, @Argument UpdateAlbumInput input) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            
            Album album = albumRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Album not found"));
            
            if (!album.getUser().getId().equals(userPrincipal.getId())) {
                throw new RuntimeException("User doesn't have access to this album");
            }
            
            if (input.getTitle() != null) {
                album.setTitle(input.getTitle());
            }
            if (input.getDescription() != null) {
                album.setDescription(input.getDescription());
            }
            if (input.getIsPublic() != null) {
                album.setIsPublic(input.getIsPublic());
            }
            
            return albumRepository.save(album);
        }
        throw new RuntimeException("User not authenticated");
    }

    @MutationMapping
    public Boolean deleteAlbum(@Argument Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            
            Album album = albumRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Album not found"));
            
            if (!album.getUser().getId().equals(userPrincipal.getId())) {
                throw new RuntimeException("User doesn't have access to this album");
            }
            
            albumRepository.delete(album);
            return true;
        }
        throw new RuntimeException("User not authenticated");
    }

    @SchemaMapping
    public List<Photo> photos(Album album) {
        return photoRepository.findByAlbumIdOrderByTakenAtDesc(album.getId());
    }

    @SchemaMapping
    public Integer photoCount(Album album) {
        log.info("Calculating photo count for album: {}", album.getId());
        Integer count = photoRepository.countByAlbumId(album.getId());
        log.info("Photo count for album {}: {}", album.getId(), count);
        return count;
    }
} 