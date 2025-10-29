package com.photodiary.resolver;

import com.photodiary.dto.CreateCommentInput;
import com.photodiary.entity.Comment;
import com.photodiary.entity.Photo;
import com.photodiary.entity.User;
import com.photodiary.repository.CommentRepository;
import com.photodiary.repository.PhotoRepository;
import com.photodiary.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;

import java.util.List;

@Controller
@RequiredArgsConstructor
public class CommentResolver {
    private final CommentRepository commentRepository;
    private final PhotoRepository photoRepository;
    private final UserRepository userRepository;

    @QueryMapping
    public List<Comment> photoComments(@Argument String photoId) {
        return commentRepository.findByPhotoIdOrderByCreatedAtDesc(Long.parseLong(photoId));
    }

    @MutationMapping
    public Comment createComment(@Argument CreateCommentInput input) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Photo photo = photoRepository.findById(Long.parseLong(input.getPhotoId()))
                .orElseThrow(() -> new RuntimeException("Photo not found"));

        Comment comment = Comment.builder()
                .content(input.getContent())
                .user(user)
                .photo(photo)
                .build();

        return commentRepository.save(comment);
    }

    @MutationMapping
    public boolean deleteComment(@Argument String id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Comment comment = commentRepository.findById(Long.parseLong(id))
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        if (!comment.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Not authorized to delete this comment");
        }

        commentRepository.delete(comment);
        return true;
    }
} 