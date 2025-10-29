package com.photodiary.config;

import com.photodiary.entity.User;
import com.photodiary.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Profile("!test")  // 테스트 환경에서 비활성화
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // 초기 사용자 생성 (이미 존재하지 않는 경우에만)
        if (!userRepository.existsByEmail("admin@example.com")) {
            User adminUser = User.builder()
                    .email("admin@example.com")
                    .username("admin")
                    .passwordHash(passwordEncoder.encode("admin123"))
                    .fullName("관리자")
                    .isActive(true)
                    .emailVerified(true)
                    .build();
            userRepository.save(adminUser);
            System.out.println("초기 관리자 계정이 생성되었습니다: admin@example.com / admin123");
        }

        if (!userRepository.existsByEmail("user@example.com")) {
            User testUser = User.builder()
                    .email("user@example.com")
                    .username("user")
                    .passwordHash(passwordEncoder.encode("user123"))
                    .fullName("테스트 사용자")
                    .isActive(true)
                    .emailVerified(true)
                    .build();
            userRepository.save(testUser);
            System.out.println("테스트 사용자 계정이 생성되었습니다: user@example.com / user123");
        }
    }
} 