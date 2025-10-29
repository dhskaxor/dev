package com.photodiary.dto;

import lombok.Data;

@Data
public class CreateCommentInput {
    private String content;
    private String photoId;
} 