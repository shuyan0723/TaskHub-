package com.example.backend.circle;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;
import com.fasterxml.jackson.databind.JsonNode;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CircleApiIntegrationTest extends ApiIntegrationTestSupport {

    @Test
    void canListPostsAndAddComments() throws Exception {
        String username = uniqueUsername();
        String auth = "Bearer " + registerAndGetToken(username);
        String title = "圈子测试帖子" + username;

        String created = mockMvc.perform(post("/api/posts")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"" + title + "\",\"content\":\"一起聊聊这本书。\"}"))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        JsonNode root = objectMapper.readTree(created);
        long postId = root.path("data").path("id").asLong();

        mockMvc.perform(get("/api/circle/posts")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].title").value(title))
                .andExpect(jsonPath("$.data.content[0].authorName").value(username))
                .andExpect(jsonPath("$.data.content[0].commentCount").value(0));

        mockMvc.perform(post("/api/circle/posts/" + postId + "/comments")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"这本书我也很喜欢\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.content").value("这本书我也很喜欢"))
                .andExpect(jsonPath("$.data.authorName").value(username));

        mockMvc.perform(get("/api/circle/posts/" + postId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.commentCount").value(1));

        mockMvc.perform(get("/api/circle/posts/" + postId + "/comments")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].content").value("这本书我也很喜欢"));
    }
}
