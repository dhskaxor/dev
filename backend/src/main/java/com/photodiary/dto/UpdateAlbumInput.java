package com.photodiary.dto;

import lombok.Data;

@Data
public class UpdateAlbumInput {
    private String title;
    private String description;
    private Boolean isPublic;
} 