package com.example.backend.user;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;
import com.fasterxml.jackson.databind.JsonNode;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserProfileIntegrationTest extends ApiIntegrationTestSupport {

    @Test
    void canUpdateProfileAndUploadAvatar() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;

        mockMvc.perform(put("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nickname\":\"新昵称\",\"bio\":\"读一点书\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nickname").value("新昵称"))
                .andExpect(jsonPath("$.data.bio").value("读一点书"));

        mockMvc.perform(patch("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bio\":\"兼容 PATCH 的简介\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.bio").value("兼容 PATCH 的简介"));

        MockMultipartFile avatar = new MockMultipartFile(
                "file", "avatar.png", "image/png", tinyPng());
        String response = mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(avatar)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").isNotEmpty())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        JsonNode root = objectMapper.readTree(response);
        String avatarUrl = root.path("data").path("avatarUrl").asText();

        mockMvc.perform(get(avatarUrl))
                .andExpect(status().isOk());

        MockMultipartFile textFile = new MockMultipartFile(
                "file", "avatar.txt", "text/plain", "not an image".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(textFile)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(40000));
    }

    @Test
    void canChangePassword() throws Exception {
        String username = uniqueUsername();
        String token = registerAndGetToken(username);
        String auth = "Bearer " + token;
        String newPassword = "newPassword123";

        mockMvc.perform(put("/api/users/me/password")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"" + DEFAULT_PASSWORD
                                + "\",\"newPassword\":\"" + newPassword + "\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + DEFAULT_PASSWORD + "\"}"))
                .andExpect(status().isUnauthorized());
        loginAndGetToken(username, newPassword);
    }

    private byte[] tinyPng() throws Exception {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "png", output);
        return output.toByteArray();
    }
}
