package com.example.backend.shelf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.example.backend.book.Chapter;
import com.example.backend.book.ChapterRepository;
import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ShelfApiIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Test
    void shelfAndProgressCanBeManaged() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);

        Book book = new Book();
        book.setTitle("Shelf Book " + suffix);
        book.setLanguage("en");
        book.setSource("TEST");
        book.setSourceId("shelf-" + suffix);
        book = bookRepository.save(book);

        Chapter chapter = new Chapter();
        chapter.setBook(book);
        chapter.setChapterIndex(0);
        chapter.setTitle("Chapter 1");
        chapter.setWordCount(10);
        chapter.setFilePath("books/test/chapter-0000.txt");
        chapter = chapterRepository.save(chapter);

        mockMvc.perform(get("/api/shelf")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));

        mockMvc.perform(put("/api/shelf/{bookId}", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"WANT_TO_READ\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("WANT_TO_READ"));

        mockMvc.perform(get("/api/shelf")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].book.id").value(book.getId()));

        mockMvc.perform(put("/api/books/{bookId}/progress", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"chapterId\":" + chapter.getId() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapterIndex").value(0))
                .andExpect(jsonPath("$.data.pageIndex").value(0));

        mockMvc.perform(put("/api/books/{bookId}/progress", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"chapterId\":" + chapter.getId() + ",\"pageIndex\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.pageIndex").value(3));

        mockMvc.perform(get("/api/books/{bookId}/progress", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapterId").value(chapter.getId()))
                .andExpect(jsonPath("$.data.pageIndex").value(3));

        mockMvc.perform(get("/api/reading-history")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].book.id").value(book.getId()))
                .andExpect(jsonPath("$.data[0].chapterId").value(chapter.getId()))
                .andExpect(jsonPath("$.data[0].chapterTitle").value("Chapter 1"))
                .andExpect(jsonPath("$.data[0].pageIndex").value(3));

        mockMvc.perform(get("/api/shelf/{bookId}", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("READING"))
                .andExpect(jsonPath("$.data.chapterIndex").value(0))
                .andExpect(jsonPath("$.data.chapterTitle").value("Chapter 1"));

        mockMvc.perform(delete("/api/shelf/{bookId}", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/shelf/{bookId}", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").doesNotExist());
    }
}
