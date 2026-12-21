package com.example.backend.user.dto;

/**
 * 登录成功的响应：token + 类型 + 有效期（秒）+ 用户信息。
 */
public class AuthResponse {

    private final String token;
    private final String tokenType;
    private final long expiresIn;
    private final UserResponse user;

    public AuthResponse(String token, String tokenType, long expiresIn, UserResponse user) {
        this.token = token;
        this.tokenType = tokenType;
        this.expiresIn = expiresIn;
        this.user = user;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }

    public long getExpiresIn() {
        return expiresIn;
    }

    public UserResponse getUser() {
        return user;
    }
}
