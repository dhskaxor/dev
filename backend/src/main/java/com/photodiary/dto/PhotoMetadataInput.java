package com.photodiary.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.math.BigDecimal;

@Data
public class PhotoMetadataInput {
    private String title;
    private String description;
    private String[] tags;
    private LocalDateTime takenAt;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String locationAddress;
} 