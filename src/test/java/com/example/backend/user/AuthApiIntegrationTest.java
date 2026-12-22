package com.example.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthApiIntegrationTest extends ApiIntegrationTestSupport {

    @Test
    void registerLoginAndGetCurrentUser() throws Exception {
        String username = uniqueUsername();
        String registerBody = objectMapper.writeValueAsString(Map.of(
                "username", username,
                "email", username + "@example.com",
                "password", DEFAULT_PASSWORD,
                "nickname", "Integration User"));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.username").value(username))
                .andExpect(jsonPath("$.data.role").value("USER"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist());

        String token = loginAndGetToken(username, DEFAULT_PASSWORD);
        assertThat(token).isNotBlank();

        mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value(username))
                .andExpect(jsonPath("$.data.email").value(username + "@example.com"));
    }

    @Test
    void registerWithInvalidFieldsReturnsValidationError() throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "username", "a",
                "email", "not-an-email",
                "password", "123"));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(40001))
                .andExpect(jsonPath("$.message", containsString("账号")))
                .andExpect(jsonPath("$.message", containsString("邮箱")))
                .andExpect(jsonPath("$.message", containsString("密码")));
    }

    @Test
    void registerWithDuplicateUsernameReturnsConflict() throws Exception {
        String username = uniqueUsername();
        register(username);

        String body = objectMapper.writeValueAsString(Map.of(
                "username", username,
                "email", username + "2@example.com",
                "password", DEFAULT_PASSWORD));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(40900))
                .andExpect(jsonPath("$.message").value("账号已存在"));
    }

    @Test
    void loginWithWrongPasswordReturnsUnauthorized() throws Exception {
        String username = uniqueUsername();
        register(username);

        String body = objectMapper.writeValueAsString(Map.of(
                "username", username,
                "password", "wrong-password"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(40100))
                .andExpect(jsonPath("$.message").value("账号或密码错误"));
    }

    @Test
    void registerWithChineseDisplayNameAndAccountWithoutEmail() throws Exception {
        String account = "账号" + uniqueUsername();
        String displayName = "书友" + account.substring(account.length() - 4);
        String body = objectMapper.writeValueAsString(Map.of(
                "username", account,
                "nickname", displayName,
                "password", DEFAULT_PASSWORD));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.username").value(account))
                .andExpect(jsonPath("$.data.nickname").value(displayName));

        String token = loginAndGetToken(account, DEFAULT_PASSWORD);
        assertThat(token).isNotBlank();
    }

    @Test
    void protectedEndpointRequiresValidToken() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(40100));

        mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.token.value"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(40100));
    }
}
