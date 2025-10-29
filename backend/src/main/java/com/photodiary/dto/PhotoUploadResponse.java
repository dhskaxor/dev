package com.photodiary.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PhotoUploadResponse {
    private PhotoDTO photo;
    private boolean success;
    private String message;
} 