package com.photodiary.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.photodiary.dto.PhotoMetadataInput;
import com.photodiary.dto.PhotoUploadResult;
import com.photodiary.service.PhotoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PhotoUploadController {

    private final PhotoService photoService;
    private final ObjectMapper objectMapper;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PhotoUploadResult> uploadPhoto(
            @RequestParam("file") MultipartFile file,
            @RequestParam("albumId") String albumId,
            @RequestParam(value = "metadata", required = false) String metadataJson
    ) {
        try {
            PhotoMetadataInput metadata = null;
            if (metadataJson != null && !metadataJson.isEmpty()) {
                metadata = objectMapper.readValue(metadataJson, PhotoMetadataInput.class);
            } else {
                metadata = new PhotoMetadataInput(); // 기본값 사용
            }
            
            PhotoUploadResult result = photoService.uploadPhoto(file, albumId, metadata);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                PhotoUploadResult.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build()
            );
        }
    }
} 