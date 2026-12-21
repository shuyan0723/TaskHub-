package com.example.backend.user.dto;

import java.time.Instant;

import com.example.backend.user.User;
import com.example.backend.user.UserRole;

/**
 * 返回给前端的用户信息：绝不包含 passwordHash。
 */
public class UserResponse {

    private final Long id;
    private final String username;
    private final String email;
    private final String nickname;
    private final UserRole role;
    private final Instant createdAt;

    private UserResponse(Long id, String username, String email,
                         String nickname, UserRole role, Instant createdAt) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.nickname = nickname;
        this.role = role;
        this.createdAt = createdAt;
    }

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getNickname(),
                user.getRole(),
                user.getCreatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getNickname() {
        return nickname;
    }

    public UserRole getRole() {
        return role;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
