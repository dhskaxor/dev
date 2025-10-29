package com.photodiary.dto;

import com.photodiary.entity.User;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AuthPayload {
    private String token;
    private String refreshToken;
    private User user;
} 