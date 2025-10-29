package com.photodiary.dto;

import lombok.Data;

@Data
public class CreateAlbumInput {
    private String title;
    private String description;
    private Boolean isPublic = false;
} 