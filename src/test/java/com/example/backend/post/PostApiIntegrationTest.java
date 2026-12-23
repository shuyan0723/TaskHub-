package com.example.backend.post;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class PostApiIntegrationTest extends ApiIntegrationTestSupport {

    @Test
    void canCreateAndListMyPosts() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;

        mockMvc.perform(post("/api/posts")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"求推荐一本短篇\",\"content\":\"适合睡前读的短篇小说。\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title").value("求推荐一本短篇"))
                .andExpect(jsonPath("$.data.content").value("适合睡前读的短篇小说。"));

        mockMvc.perform(get("/api/posts/my")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].title").value("求推荐一本短篇"));
    }
}
