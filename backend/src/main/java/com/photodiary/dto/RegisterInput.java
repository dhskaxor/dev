package com.photodiary.dto;

import lombok.Data;

@Data
public class RegisterInput {
    private String email;
    private String username;
    private String password;
    private String fullName;
} 