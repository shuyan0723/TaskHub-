package com.example.backend.booktest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookTestApiIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private BookRepository bookRepository;

    @Test
    void recommendsThreeBooksFromAnswers() throws Exception {
        seedBooks();
        String auth = "Bearer " + registerAndGetToken(uniqueUsername());

        mockMvc.perform(post("/api/book-test/recommend")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookPageKey\":\"renjian\",\"personalityKey\":\"slow\","
                                + "\"readingPreferenceKey\":\"meaning\",\"personaKey\":\"sushi\","
                                + "\"traitKey\":\"sushi_kuoda\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.keywords.length()").value(3))
                .andExpect(jsonPath("$.data.keywords[0]").value("清醒"))
                .andExpect(jsonPath("$.data.books.length()").value(3))
                .andExpect(jsonPath("$.data.books[0].book.title").value("东坡志林"))
                .andExpect(jsonPath("$.data.books[0].reason").isNotEmpty())
                .andExpect(jsonPath("$.data.books[1].book.title").value("人间词话"))
                .andExpect(jsonPath("$.data.books[2].book.title").value("呐喊"));
    }

    @Test
    void rejectsInvalidAnswers() throws Exception {
        seedBooks();
        String auth = "Bearer " + registerAndGetToken(uniqueUsername());

        mockMvc.perform(post("/api/book-test/recommend")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookPageKey\":\"renjian\",\"personalityKey\":\"slow\","
                                + "\"readingPreferenceKey\":\"meaning\",\"personaKey\":\"sushi\","
                                + "\"traitKey\":\"luxun_qingxing\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("测试答案不合法"));

        mockMvc.perform(post("/api/book-test/recommend")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookPageKey\":\"unknown\",\"personalityKey\":\"slow\","
                                + "\"readingPreferenceKey\":\"meaning\",\"personaKey\":\"sushi\","
                                + "\"traitKey\":\"sushi_kuoda\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("书页答案不合法"));

        mockMvc.perform(post("/api/book-test/recommend")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookPageKey\":\"renjian\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void recommendRequiresLogin() throws Exception {
        mockMvc.perform(post("/api/book-test/recommend")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookPageKey\":\"renjian\",\"personalityKey\":\"slow\","
                                + "\"readingPreferenceKey\":\"meaning\",\"personaKey\":\"sushi\","
                                + "\"traitKey\":\"sushi_kuoda\"}"))
                .andExpect(status().isUnauthorized());
    }

    private void seedBooks() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        seedBook("人间词话", "book-test-" + suffix + "-1");
        seedBook("东坡志林", "book-test-" + suffix + "-2");
        seedBook("李太白集", "book-test-" + suffix + "-3");
        seedBook("呐喊", "book-test-" + suffix + "-4");
        seedBook("世说新语", "book-test-" + suffix + "-5");
    }

    private void seedBook(String title, String sourceId) {
        Book book = new Book();
        book.setTitle(title);
        book.setLanguage("zh");
        book.setSource("TEST");
        book.setSourceId(sourceId);
        bookRepository.save(book);
    }
}
