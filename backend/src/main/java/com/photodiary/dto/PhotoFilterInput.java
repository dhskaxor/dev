package com.photodiary.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PhotoFilterInput {
    private Long albumId;
    private Long userId;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean hasLocation;
    private String[] tags;
} 