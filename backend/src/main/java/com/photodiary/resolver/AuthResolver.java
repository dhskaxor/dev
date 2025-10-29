package com.photodiary.resolver;

import com.photodiary.dto.AuthPayload;
import com.photodiary.dto.LoginInput;
import com.photodiary.dto.RegisterInput;
import com.photodiary.entity.User;
import com.photodiary.repository.UserRepository;
import com.photodiary.security.JwtUtil;
import com.photodiary.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
@Slf4j
public class AuthResolver {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    @QueryMapping
    public User me() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            return userRepository.findById(userPrincipal.getId())
                    .orElseThrow(() -> new RuntimeException("User not found"));
        }
        return null;
    }

    @MutationMapping
    public AuthPayload register(@Argument RegisterInput input) {
        // Check if user already exists
        if (userRepository.existsByEmail(input.getEmail())) {
            throw new RuntimeException("Email already exists");
        }
        
        if (userRepository.existsByUsername(input.getUsername())) {
            throw new RuntimeException("Username already exists");
        }

        // Create new user
        User user = User.builder()
                .email(input.getEmail())
                .username(input.getUsername())
                .passwordHash(passwordEncoder.encode(input.getPassword()))
                .fullName(input.getFullName())
                .build();

        user = userRepository.save(user);

        // Generate tokens
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(input.getUsername(), input.getPassword())
        );

        String token = jwtUtil.generateToken(authentication);
        String refreshToken = jwtUtil.generateRefreshToken(user.getId());

        return AuthPayload.builder()
                .token(token)
                .refreshToken(refreshToken)
                .user(user)
                .build();
    }

    @MutationMapping
    public AuthPayload login(@Argument LoginInput input) {
        try {
            log.info("로그인 시도 - 이메일/사용자 이름: {}", input.getEmailOrUsername());
            
            // 먼저 사용자를 찾습니다
            User user = userRepository.findActiveUserByEmail(input.getEmailOrUsername())
                    .or(() -> userRepository.findActiveUserByUsername(input.getEmailOrUsername()))
                    .orElseThrow(() -> {
                        log.error("사용자를 찾을 수 없음: {}", input.getEmailOrUsername());
                        return new RuntimeException("이메일/사용자 이름 또는 비밀번호가 올바르지 않습니다.");
                    });

            log.info("사용자 찾음 - 사용자 이름: {}, 이메일: {}", user.getUsername(), user.getEmail());

            // 찾은 사용자의 username으로 인증을 시도합니다
            try {
                Authentication authentication = authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(user.getUsername(), input.getPassword())
                );
                log.info("인증 성공 - 사용자: {}", user.getUsername());

                String token = jwtUtil.generateToken(authentication);
                String refreshToken = jwtUtil.generateRefreshToken(user.getId());
                log.info("토큰 생성 완료 - 사용자: {}", user.getUsername());

                return AuthPayload.builder()
                        .token(token)
                        .refreshToken(refreshToken)
                        .user(user)
                        .build();
            } catch (Exception e) {
                log.error("인증 실패 - 사용자: {}, 오류: {}", user.getUsername(), e.getMessage());
                throw new RuntimeException("이메일/사용자 이름 또는 비밀번호가 올바르지 않습니다.");
            }
        } catch (Exception e) {
            log.error("로그인 실패 - 이메일/사용자 이름: {}, 오류: {}", input.getEmailOrUsername(), e.getMessage(), e);
            throw new RuntimeException("이메일/사용자 이름 또는 비밀번호가 올바르지 않습니다.");
        }
    }

    @MutationMapping
    public AuthPayload refreshToken(@Argument String refreshToken) {
        if (!jwtUtil.validateToken(refreshToken)) {
            throw new RuntimeException("Invalid refresh token");
        }

        Long userId = jwtUtil.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        UserPrincipal userPrincipal = UserPrincipal.create(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userPrincipal, null, userPrincipal.getAuthorities()
        );

        String newToken = jwtUtil.generateToken(authentication);
        String newRefreshToken = jwtUtil.generateRefreshToken(userId);

        return AuthPayload.builder()
                .token(newToken)
                .refreshToken(newRefreshToken)
                .user(user)
                .build();
    }
} 