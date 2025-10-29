package com.photodiary.repository;

import com.photodiary.entity.Album;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AlbumRepository extends JpaRepository<Album, Long> {
    
    List<Album> findByUserId(Long userId);
    
    List<Album> findByUserIdOrderByCreatedAtDesc(Long userId);
    
    @Query("SELECT a FROM Album a WHERE a.isPublic = true ORDER BY a.createdAt DESC")
    Page<Album> findPublicAlbums(Pageable pageable);
    
    @Query("SELECT a FROM Album a WHERE a.user.id = :userId AND a.isPublic = :isPublic ORDER BY a.createdAt DESC")
    List<Album> findByUserIdAndIsPublic(@Param("userId") Long userId, @Param("isPublic") Boolean isPublic);
    
    @Query("SELECT a FROM Album a JOIN a.members m WHERE m.user.id = :userId ORDER BY a.createdAt DESC")
    List<Album> findAlbumsByMembership(@Param("userId") Long userId);
    
    @Query("SELECT a FROM Album a WHERE a.id = :albumId AND " +
           "(a.isPublic = true OR a.user.id = :userId OR " +
           "EXISTS (SELECT 1 FROM AlbumMember am WHERE am.album.id = a.id AND am.user.id = :userId))")
    Optional<Album> findAccessibleAlbum(@Param("albumId") Long albumId, @Param("userId") Long userId);
    
    @Query("SELECT COUNT(p) FROM Photo p WHERE p.album.id = :albumId")
    Long countPhotosByAlbumId(@Param("albumId") Long albumId);
} 