package com.example.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

import com.example.backend.user.User;
import com.example.backend.user.UserRole;

import io.jsonwebtoken.JwtException;

class JwtServiceTest {

    private static final String SECRET = "unit-test-secret-key-that-is-at-least-32-bytes-long";

    private final JwtService jwtService = new JwtService(SECRET, 60);

    @Test
    void generatedTokenShouldContainUsernameAndBeValid() {
        User user = user("alice");
        String token = jwtService.generateToken(user);

        assertThat(token.split("\\.")).hasSize(3);
        assertThat(jwtService.extractUsername(token)).isEqualTo("alice");
        assertThat(jwtService.isTokenValid(token, userDetails("alice"))).isTrue();
    }

    @Test
    void tokenShouldBeInvalidForAnotherUser() {
        String token = jwtService.generateToken(user("alice"));

        assertThat(jwtService.isTokenValid(token, userDetails("bob"))).isFalse();
    }

    @Test
    void malformedTokenShouldThrowJwtException() {
        assertThatThrownBy(() -> jwtService.extractUsername("not-a-jwt"))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void expiredTokenShouldThrowJwtException() {
        JwtService expiredJwtService = new JwtService(SECRET, -1);
        String token = expiredJwtService.generateToken(user("alice"));

        assertThatThrownBy(() -> expiredJwtService.isTokenValid(token, userDetails("alice")))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void shortSecretShouldBeRejected() {
        assertThatThrownBy(() -> new JwtService("too-short", 60))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32");
    }

    @Test
    void expirationSecondsShouldMatchConfiguredMinutes() {
        assertThat(jwtService.getExpirationSeconds()).isEqualTo(3600L);
    }

    private User user(String username) {
        User user = new User();
        user.setId(1L);
        user.setUsername(username);
        user.setRole(UserRole.USER);
        return user;
    }

    private UserDetails userDetails(String username) {
        return new LoginUser(1L, username, "ignored", UserRole.USER);
    }
}
