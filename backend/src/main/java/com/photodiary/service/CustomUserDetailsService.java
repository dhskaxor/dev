package com.photodiary.service;

import com.photodiary.entity.User;
import com.photodiary.repository.UserRepository;
import com.photodiary.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        log.info("Attempting to load user by username/email: {}", usernameOrEmail);
        
        try {
            User user = userRepository.findActiveUserByUsername(usernameOrEmail)
                    .or(() -> userRepository.findActiveUserByEmail(usernameOrEmail))
                    .orElseThrow(() -> new UsernameNotFoundException("사용자를 찾을 수 없습니다: " + usernameOrEmail));

            log.info("User found: {}", user.getUsername());
            UserPrincipal userPrincipal = UserPrincipal.create(user);
            log.info("UserPrincipal created successfully for user: {}", user.getUsername());
            
            return userPrincipal;
        } catch (Exception e) {
            log.error("Error loading user by username/email: {}", usernameOrEmail, e);
            throw new UsernameNotFoundException("사용자 로드 중 오류 발생: " + e.getMessage());
        }
    }

    public UserDetails loadUserById(Long id) {
        log.info("Attempting to load user by ID: {}", id);
        
        try {
            User user = userRepository.findById(id)
                    .orElseThrow(() -> new UsernameNotFoundException("사용자를 찾을 수 없습니다. ID: " + id));

            log.info("User found by ID: {}", user.getUsername());
            return UserPrincipal.create(user);
        } catch (Exception e) {
            log.error("Error loading user by ID: {}", id, e);
            throw new UsernameNotFoundException("사용자 로드 중 오류 발생: " + e.getMessage());
        }
    }
} 