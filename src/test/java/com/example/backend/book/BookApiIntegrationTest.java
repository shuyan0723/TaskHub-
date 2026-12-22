package com.example.backend.book;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookApiIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Autowired
    private AuthorRepository authorRepository;

    @Autowired
    private TagRepository tagRepository;

    @Test
    void bookQueriesRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/books"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(40100));
    }

    @Test
    void canReadBooksChaptersAndContent() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String sourceId = "api-" + suffix;
        String title = "API Book " + suffix;

        Author author = authorRepository.save(new Author("API Author " + suffix));
        Tag tag = tagRepository.save(new Tag("API Tag " + suffix));

        Book book = new Book();
        book.setTitle(title);
        book.setDescription("Book description");
        book.setLanguage("en");
        book.setWordCount(2);
        book.setSource("GUTENBERG");
        book.setSourceId(sourceId);
        book.setSourceUrl("https://www.gutenberg.org/ebooks/" + sourceId);
        book.setLicense("Public Domain");
        book.getAuthors().add(author);
        book.getTags().add(tag);
        book = bookRepository.save(book);

        Path storageRoot = Paths.get("target/test-storage").toAbsolutePath().normalize();
        String relativePath = "books/gutenberg-" + sourceId + "/chapter-0000.txt";
        Path chapterFile = storageRoot.resolve(relativePath);
        Files.createDirectories(chapterFile.getParent());
        Files.writeString(chapterFile, "Hello from the chapter file.", StandardCharsets.UTF_8);

        Chapter chapter = new Chapter();
        chapter.setBook(book);
        chapter.setChapterIndex(0);
        chapter.setTitle("Chapter 1");
        chapter.setWordCount(5);
        chapter.setFilePath(relativePath);
        chapter = chapterRepository.save(chapter);

        mockMvc.perform(get("/api/books")
                        .param("keyword", title)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].id").value(book.getId()))
                .andExpect(jsonPath("$.data.content[0].chapterCount").value(1))
                .andExpect(jsonPath("$.data.content[0].authors[0]").value("API Author " + suffix))
                .andExpect(jsonPath("$.data.content[0].tags[0]").value("API Tag " + suffix));

        mockMvc.perform(get("/api/books/{id}", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value(title));

        mockMvc.perform(get("/api/books/{id}/chapters", book.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].chapterIndex").value(0))
                .andExpect(jsonPath("$.data[0].title").value("Chapter 1"));

        mockMvc.perform(get("/api/books/{id}/chapters/{chapterId}", book.getId(), chapter.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapterId").value(chapter.getId()))
                .andExpect(jsonPath("$.data.content", containsString("Hello from the chapter file.")));

        mockMvc.perform(get("/api/books")
                        .param("page", "-1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(40001));

        mockMvc.perform(get("/api/books/999999")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(40400));

        mockMvc.perform(get("/api/home")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.continueReading").isArray())
                .andExpect(jsonPath("$.data.recommendations.totalElements").isNumber());
    }

    @Test
    void homeFeedPrioritizesChineseBooks() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Tag tag = tagRepository.save(new Tag("ZH-Test-Tag-" + suffix));

        Book chineseBook = new Book();
        chineseBook.setTitle("中文测试书 " + suffix);
        chineseBook.setLanguage("zh");
        chineseBook.setSource("TEST");
        chineseBook.setSourceId("zh-" + suffix);
        chineseBook.getTags().add(tag);
        bookRepository.save(chineseBook);

        Book englishBook = new Book();
        englishBook.setTitle("English Test " + suffix);
        englishBook.setLanguage("en");
        englishBook.setSource("TEST");
        englishBook.setSourceId("en-" + suffix);
        bookRepository.save(englishBook);

        mockMvc.perform(get("/api/home")
                        .param("page", "0")
                        .param("size", "20")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recommendations.content[0].language").value("zh"));

        mockMvc.perform(get("/api/home")
                        .param("tag", "ZH-Test-Tag-" + suffix)
                        .param("page", "0")
                        .param("size", "20")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recommendations.content[0].title")
                        .value("中文测试书 " + suffix))
                .andExpect(jsonPath("$.data.recommendations.totalElements").value(1));

        mockMvc.perform(get("/api/home")
                        .param("keyword", "中文测试书 " + suffix)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recommendations.content[0].title")
                        .value("中文测试书 " + suffix))
                .andExpect(jsonPath("$.data.recommendations.totalElements").value(1));
    }
}
