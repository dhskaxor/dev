package com.photodiary.dto;

import lombok.Data;

@Data
public class UpdatePhotoInput {
    private String title;
    private String description;
    private String[] tags;
} 