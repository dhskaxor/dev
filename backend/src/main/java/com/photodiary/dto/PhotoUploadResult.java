package com.photodiary.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PhotoUploadResult {
    private boolean success;
    private String message;
    private PhotoDTO photo;
} 