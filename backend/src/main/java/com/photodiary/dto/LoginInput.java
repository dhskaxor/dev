package com.photodiary.dto;

import lombok.Data;

@Data
public class LoginInput {
    private String emailOrUsername;
    private String password;
} 