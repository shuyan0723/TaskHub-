package com.example.backend.recommendation;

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

import com.example.backend.book.Author;
import com.example.backend.book.AuthorRepository;
import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.Tag;
import com.example.backend.book.TagRepository;
import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RecommendationApiIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private TagRepository tagRepository;

    @Autowired
    private AuthorRepository authorRepository;

    @Test
    void recommendsSimilarBooksAndExcludesShelfBooks() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Tag tag = tagRepository.save(new Tag("RecTag-" + suffix));
        Author author = authorRepository.save(new Author("RecAuthor-" + suffix));

        Book source = book("Source " + suffix, "source-" + suffix);
        source.getTags().add(tag);
        source.getAuthors().add(author);
        source = bookRepository.save(source);

        Book candidate = book("Candidate " + suffix, "candidate-" + suffix);
        candidate.getTags().add(tag);
        candidate.getAuthors().add(author);
        candidate = bookRepository.save(candidate);

        mockMvc.perform(put("/api/shelf/{bookId}", source.getId())
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READING\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/recommendations/books")
                        .param("page", "0")
                        .param("size", "5")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].book.id").value(candidate.getId()))
                .andExpect(jsonPath("$.data.items[0].reason").isNotEmpty())
                .andExpect(jsonPath("$.data.total").isNumber());
    }

    @Test
    void emptyShelfFallsBackToHomeFeed() throws Exception {
        String token = registerAndGetToken(uniqueUsername());

        mockMvc.perform(get("/api/recommendations/books")
                        .param("page", "0")
                        .param("size", "3")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items").isArray())
                .andExpect(jsonPath("$.data.page").value(0));
    }

    private Book book(String title, String sourceId) {
        Book book = new Book();
        book.setTitle(title);
        book.setLanguage("zh");
        book.setSource("TEST");
        book.setSourceId(sourceId);
        return book;
    }
}
