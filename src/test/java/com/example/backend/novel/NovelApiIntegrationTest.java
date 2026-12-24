package com.example.backend.novel;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
class NovelApiIntegrationTest extends ApiIntegrationTestSupport {

    @Test
    void ownerCanCreateManageAndDeleteNovel() throws Exception {
        String auth = "Bearer " + registerAndGetToken(uniqueUsername());

        String createResponse = mockMvc.perform(post("/api/novels")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"我的第一本小说\",\"genre\":\"玄幻\",\"synopsis\":\"一个关于阅读的故事\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("我的第一本小说"))
                .andExpect(jsonPath("$.data.genre").value("玄幻"))
                .andExpect(jsonPath("$.data.status").value("ONGOING"))
                .andExpect(jsonPath("$.data.ownedByMe").value(true))
                .andExpect(jsonPath("$.data.chapterCount").value(0))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        long novelId = objectMapper.readTree(createResponse).path("data").path("id").asLong();

        mockMvc.perform(put("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"改名后的作品\",\"genre\":\"科幻\",\"synopsis\":\"新的简介\","
                                + "\"status\":\"COMPLETED\",\"coverColor\":\"purple\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("改名后的作品"))
                .andExpect(jsonPath("$.data.genre").value("科幻"))
                .andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.coverColor").value("purple"));

        mockMvc.perform(post("/api/novels/{id}/chapters", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"第一章\",\"content\":\"第一章发布内容的正文\",\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapterIndex").value(0))
                .andExpect(jsonPath("$.data.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.data.wordCount").value(10));

        String chapterResponse = mockMvc.perform(post("/api/novels/{id}/chapters", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"第二章\",\"content\":\"草稿正文\",\"status\":\"DRAFT\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapterIndex").value(1))
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        long secondChapterId = objectMapper.readTree(chapterResponse).path("data").path("id").asLong();

        String detailResponse = mockMvc.perform(get("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.novel.chapterCount").value(2))
                .andExpect(jsonPath("$.data.novel.publishedChapterCount").value(1))
                .andExpect(jsonPath("$.data.novel.wordCount").value(14))
                .andExpect(jsonPath("$.data.chapters.length()").value(2))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        long firstChapterId = objectMapper.readTree(detailResponse)
                .path("data").path("chapters").path(0).path("id").asLong();

        mockMvc.perform(get("/api/novels/{id}/chapters/{chapterId}", novelId, firstChapterId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").value("第一章发布内容的正文"));

        mockMvc.perform(delete("/api/novels/{id}/chapters/{chapterId}", novelId, firstChapterId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapters.length()").value(1))
                .andExpect(jsonPath("$.data.chapters[0].id").value(secondChapterId))
                .andExpect(jsonPath("$.data.chapters[0].chapterIndex").value(0));

        mockMvc.perform(delete("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isNotFound());
    }

    @Test
    void readersSeePublishedChaptersAndIncrementHeat() throws Exception {
        String ownerAuth = "Bearer " + registerAndGetToken(uniqueUsername());
        String readerToken = registerAndGetToken(uniqueUsername());
        String readerAuth = "Bearer " + readerToken;

        long novelId = createNovel(ownerAuth, "热度测试小说", "ONGOING");
        mockMvc.perform(post("/api/novels/{id}/chapters", novelId)
                        .header(HttpHeaders.AUTHORIZATION, ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"草稿章\",\"content\":\"草稿\",\"status\":\"DRAFT\"}"))
                .andExpect(status().isOk());
        String publishedResponse = mockMvc.perform(post("/api/novels/{id}/chapters", novelId)
                        .header(HttpHeaders.AUTHORIZATION, ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"发布章\",\"content\":\"第一章发布内容的正文\",\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        long publishedChapterId = objectMapper.readTree(publishedResponse)
                .path("data").path("id").asLong();

        mockMvc.perform(get("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.novel.viewCount").value(1))
                .andExpect(jsonPath("$.data.novel.chapterCount").value(1))
                .andExpect(jsonPath("$.data.novel.publishedChapterCount").value(1))
                .andExpect(jsonPath("$.data.novel.wordCount").value(10))
                .andExpect(jsonPath("$.data.novel.heat").value(6))
                .andExpect(jsonPath("$.data.novel.likedByMe").value(false))
                .andExpect(jsonPath("$.data.novel.ownedByMe").value(false))
                .andExpect(jsonPath("$.data.chapters.length()").value(1))
                .andExpect(jsonPath("$.data.chapters[0].id").value(publishedChapterId))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        String ownerDetail = mockMvc.perform(get("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, ownerAuth))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        long draftChapterId = objectMapper.readTree(ownerDetail)
                .path("data").path("chapters").path(0).path("id").asLong();

        mockMvc.perform(get("/api/novels/{id}/chapters/{chapterId}", novelId, draftChapterId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/novels/{id}/chapters/{chapterId}", novelId, publishedChapterId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").value("第一章发布内容的正文"));

        mockMvc.perform(post("/api/novels/{id}/like", novelId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.likedByMe").value(true))
                .andExpect(jsonPath("$.data.likeCount").value(1))
                .andExpect(jsonPath("$.data.heat").value(16));

        mockMvc.perform(get("/api/novels/square")
                        .header(HttpHeaders.AUTHORIZATION, readerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(novelId))
                .andExpect(jsonPath("$.data[0].likedByMe").value(true))
                .andExpect(jsonPath("$.data[0].authorName").isNotEmpty());

        mockMvc.perform(post("/api/novels/{id}/like", novelId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.likedByMe").value(false))
                .andExpect(jsonPath("$.data.likeCount").value(0))
                .andExpect(jsonPath("$.data.heat").value(6));

        mockMvc.perform(post("/api/novels/{id}/like", novelId)
                        .header(HttpHeaders.AUTHORIZATION, ownerAuth))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"篡改\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/novels/{id}/chapters", novelId)
                        .header(HttpHeaders.AUTHORIZATION, readerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"越权章节\",\"content\":\"内容\",\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void draftNovelIsPrivateUntilPublished() throws Exception {
        String ownerAuth = "Bearer " + registerAndGetToken(uniqueUsername());
        String otherAuth = "Bearer " + registerAndGetToken(uniqueUsername());
        long novelId = createNovel(ownerAuth, "私密草稿", "DRAFT");

        mockMvc.perform(get("/api/novels/{id}", novelId)
                        .header(HttpHeaders.AUTHORIZATION, otherAuth))
                .andExpect(status().isNotFound());
        String squareResponse = mockMvc.perform(get("/api/novels/square")
                        .header(HttpHeaders.AUTHORIZATION, otherAuth))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        boolean squareContainsDraft = false;
        for (JsonNode item : objectMapper.readTree(squareResponse).path("data")) {
            if (item.path("id").asLong() == novelId) {
                squareContainsDraft = true;
            }
        }
        assertTrue(!squareContainsDraft, "草稿小说不应出现在小说广场");
        mockMvc.perform(get("/api/novels/mine")
                        .header(HttpHeaders.AUTHORIZATION, ownerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(post("/api/novels/{id}/chapters", novelId)
                        .header(HttpHeaders.AUTHORIZATION, ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"空章节\",\"content\":\"   \",\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("章节正文不能为空"));
    }

    @Test
    void novelEndpointsRequireLogin() throws Exception {
        mockMvc.perform(get("/api/novels/mine"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/novels")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"未登录\"}"))
                .andExpect(status().isUnauthorized());
    }

    private long createNovel(String auth, String title, String status) throws Exception {
        String response = mockMvc.perform(post("/api/novels")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"" + title + "\",\"genre\":\"测试\",\"status\":\"" + status + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return objectMapper.readTree(response).path("data").path("id").asLong();
    }

}
