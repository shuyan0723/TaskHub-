package com.example.backend.user;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import com.example.backend.book.Author;
import com.example.backend.book.AuthorRepository;
import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.Tag;
import com.example.backend.book.TagRepository;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.support.ApiIntegrationTestSupport;
import com.fasterxml.jackson.databind.JsonNode;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AvatarGenerationIntegrationTest extends ApiIntegrationTestSupport {

    @MockitoBean
    private AvatarImageClient avatarImageClient;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private TagRepository tagRepository;

    @Autowired
    private AuthorRepository authorRepository;

    @Test
    void generatesAvatarFromShelfPreferences() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);

        Tag tag = tagRepository.save(new Tag("Science Fiction " + suffix));
        Author author = authorRepository.save(new Author("Jules Verne " + suffix));
        Book book = new Book();
        book.setTitle("Favorite Book " + suffix);
        book.setLanguage("en");
        book.setSource("TEST");
        book.setSourceId("avatar-" + suffix);
        book.getTags().add(tag);
        book.getAuthors().add(author);
        book = bookRepository.save(book);

        mockMvc.perform(put("/api/shelf/{bookId}", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READING\"}"))
                .andExpect(status().isOk());

        when(avatarImageClient.generate(anyString())).thenReturn(tinyJpeg());
        JsonNode preview = generatePreview(auth);

        ArgumentCaptor<String> promptCaptor = ArgumentCaptor.forClass(String.class);
        verify(avatarImageClient).generate(promptCaptor.capture());
        String prompt = promptCaptor.getValue();
        assertTrue(prompt.contains(tag.getName()), "提示词应包含用户喜欢的标签");
        assertTrue(prompt.contains(author.getName()), "提示词应包含用户喜欢的作者");

        String previewUrl = preview.path("previewUrl").asText();
        String previewId = preview.path("previewId").asText();
        mockMvc.perform(get(previewUrl)).andExpect(status().isOk());

        String meBeforeConfirm = mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertTrue(objectMapper.readTree(meBeforeConfirm).path("data").path("avatarUrl").isNull(),
                "生成预览不应直接替换头像");

        String confirmResponse = mockMvc.perform(post("/api/users/me/avatar/ai/confirm")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"previewId\":\"" + previewId + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").isNotEmpty())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        String avatarUrl = objectMapper.readTree(confirmResponse).path("data").path("avatarUrl").asText();
        mockMvc.perform(get(avatarUrl)).andExpect(status().isOk());
        mockMvc.perform(get(previewUrl)).andExpect(status().isNotFound());
    }

    @Test
    void generatesAvatarWithoutShelfBooks() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        when(avatarImageClient.generate(anyString())).thenReturn(tinyJpeg());

        generatePreview("Bearer " + token);
    }

    @Test
    void returnsFriendlyErrorWhenGenerationFails() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        when(avatarImageClient.generate(anyString()))
                .thenThrow(new BusinessException(ErrorCode.INTERNAL_ERROR, "AI 头像生成失败，请稍后重试"));

        mockMvc.perform(post("/api/users/me/avatar/ai")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("AI 头像生成失败，请稍后重试"));
    }

    @Test
    void usesUserPromptWhenProvided() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        when(avatarImageClient.generate(anyString())).thenReturn(tinyJpeg());
        String customPrompt = "窗边看书的女孩，暖黄台灯，扁平插画";

        mockMvc.perform(post("/api/users/me/avatar/ai")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"prompt\":\"" + customPrompt + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.previewUrl").isNotEmpty());

        ArgumentCaptor<String> promptCaptor = ArgumentCaptor.forClass(String.class);
        verify(avatarImageClient).generate(promptCaptor.capture());
        assertTrue(promptCaptor.getValue().contains(customPrompt), "提示词应包含用户输入的描述");
    }

    @Test
    void rejectsTooLongUserPrompt() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String longPrompt = "a".repeat(201);

        mockMvc.perform(post("/api/users/me/avatar/ai")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"prompt\":\"" + longPrompt + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("prompt: 头像提示词不能超过 200 字"));

        verify(avatarImageClient, never()).generate(anyString());
    }

    @Test
    void regeneratingPreviewReplacesPreviousPreview() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;
        when(avatarImageClient.generate(anyString())).thenReturn(tinyJpeg());

        JsonNode first = generatePreview(auth);
        JsonNode second = generatePreview(auth);

        mockMvc.perform(get(first.path("previewUrl").asText())).andExpect(status().isNotFound());
        mockMvc.perform(post("/api/users/me/avatar/ai/confirm")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"previewId\":\"" + second.path("previewId").asText() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").isNotEmpty());
    }

    @Test
    void cannotConfirmAnotherUsersPreview() throws Exception {
        String ownerToken = registerAndGetToken(uniqueUsername());
        String otherToken = registerAndGetToken(uniqueUsername());
        when(avatarImageClient.generate(anyString())).thenReturn(tinyJpeg());
        JsonNode preview = generatePreview("Bearer " + ownerToken);

        mockMvc.perform(post("/api/users/me/avatar/ai/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"previewId\":\"" + preview.path("previewId").asText() + "\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void avatarGenerationRequiresLogin() throws Exception {
        mockMvc.perform(post("/api/users/me/avatar/ai"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/users/me/avatar/ai/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"previewId\":\"preview-user-1-test.jpg\"}"))
                .andExpect(status().isUnauthorized());
    }

    private JsonNode generatePreview(String auth) throws Exception {
        String response = mockMvc.perform(post("/api/users/me/avatar/ai")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.previewId").isNotEmpty())
                .andExpect(jsonPath("$.data.previewUrl").isNotEmpty())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return objectMapper.readTree(response).path("data");
    }

    private byte[] tinyJpeg() throws Exception {
        BufferedImage image = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "jpg", output);
        return output.toByteArray();
    }
}
