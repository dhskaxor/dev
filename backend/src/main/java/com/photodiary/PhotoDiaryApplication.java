package com.photodiary;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class PhotoDiaryApplication {

    public static void main(String[] args) {
        SpringApplication.run(PhotoDiaryApplication.class, args);
    }

} 