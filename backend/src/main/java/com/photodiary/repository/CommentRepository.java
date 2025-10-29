package com.photodiary.repository;

import com.photodiary.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByPhotoIdOrderByCreatedAtDesc(Long photoId);
} 