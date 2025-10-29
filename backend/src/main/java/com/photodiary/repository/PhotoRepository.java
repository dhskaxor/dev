package com.photodiary.repository;

import com.photodiary.entity.Photo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PhotoRepository extends JpaRepository<Photo, Long> {
    
    List<Photo> findByAlbumId(Long albumId);
    
    List<Photo> findByUserId(Long userId);
    
    @Query("SELECT p FROM Photo p WHERE p.album.id = :albumId ORDER BY p.takenAt DESC, p.createdAt DESC")
    List<Photo> findByAlbumIdOrderByTakenAtDesc(@Param("albumId") Long albumId);
    
    @Query("SELECT p FROM Photo p WHERE p.user.id = :userId AND p.takenAt BETWEEN :startDate AND :endDate ORDER BY p.takenAt")
    List<Photo> findByUserIdAndTakenAtBetween(@Param("userId") Long userId, 
                                            @Param("startDate") LocalDateTime startDate, 
                                            @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT p FROM Photo p WHERE p.latitude IS NOT NULL AND p.longitude IS NOT NULL AND p.user.id = :userId")
    List<Photo> findPhotosWithLocationByUserId(@Param("userId") Long userId);
    
    @Query("SELECT p FROM Photo p WHERE p.latitude IS NOT NULL AND p.longitude IS NOT NULL AND p.album.id = :albumId")
    List<Photo> findPhotosWithLocationByAlbumId(@Param("albumId") Long albumId);
    
    @Query("SELECT p FROM Photo p WHERE p.user.id = :userId AND DATE(p.takenAt) = DATE(:date) ORDER BY p.takenAt")
    List<Photo> findByUserIdAndTakenAtDate(@Param("userId") Long userId, @Param("date") LocalDateTime date);
    
    @Query("SELECT p FROM Photo p JOIN p.album a WHERE a.isPublic = true ORDER BY p.createdAt DESC")
    Page<Photo> findPublicPhotos(Pageable pageable);
    
    @Query(value = "SELECT * FROM photos WHERE album_id = :albumId AND " +
                  "(:tags IS NULL OR JSON_CONTAINS(tags, :tags))",
           nativeQuery = true)
    List<Photo> findByAlbumIdAndTags(@Param("albumId") Long albumId, @Param("tags") String tags);
    
    // MySQL specific queries for time-series data
    @Query(value = "SELECT * FROM photos WHERE user_id = :userId AND created_at >= NOW() - INTERVAL 30 DAY ORDER BY created_at DESC",
           nativeQuery = true)
    List<Photo> findRecentPhotosByUserId(@Param("userId") Long userId);
    
    @Query(value = "SELECT DATE(taken_at) as date, COUNT(*) as count FROM photos WHERE user_id = :userId " +
                  "AND taken_at >= :startDate AND taken_at <= :endDate GROUP BY DATE(taken_at) ORDER BY date",
           nativeQuery = true)
    List<Object[]> getPhotoCountsByDate(@Param("userId") Long userId, 
                                       @Param("startDate") LocalDateTime startDate,
                                       @Param("endDate") LocalDateTime endDate);

    @Query("SELECT COUNT(p) FROM Photo p WHERE p.album.id = :albumId")
    Integer countByAlbumId(@Param("albumId") Long albumId);
} 