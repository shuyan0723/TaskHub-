package com.example.backend.readingstats;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
class ReadingStatsIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Test
    void recordsReadingTimeAndCoinsPerBook() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;
        TestBook first = createBookWithChapter("第一本书");
        TestBook second = createBookWithChapter("第二本书");

        openBook(auth, first.bookId());
        saveProgress(auth, first.bookId(), first.chapterId());
        recordReading(auth, 70);
        mockMvc.perform(get("/api/reading-stats")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalReadingSeconds").value(70))
                .andExpect(jsonPath("$.data.totalCoinsEarned").value(10))
                .andExpect(jsonPath("$.data.todayReadingSeconds").value(70))
                .andExpect(jsonPath("$.data.bookCount").value(1))
                .andExpect(jsonPath("$.data.books[0].book.id").value(first.bookId()))
                .andExpect(jsonPath("$.data.books[0].readingSeconds").value(70))
                .andExpect(jsonPath("$.data.books[0].coinsEarned").value(10));

        openBook(auth, second.bookId());
        saveProgress(auth, second.bookId(), second.chapterId());
        recordReading(auth, 60);
        mockMvc.perform(get("/api/reading-stats")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalReadingSeconds").value(130))
                .andExpect(jsonPath("$.data.totalCoinsEarned").value(20))
                .andExpect(jsonPath("$.data.bookCount").value(2))
                .andExpect(jsonPath("$.data.books[0].book.id").value(second.bookId()))
                .andExpect(jsonPath("$.data.books[0].readingSeconds").value(60))
                .andExpect(jsonPath("$.data.books[0].coinsEarned").value(10))
                .andExpect(jsonPath("$.data.books[1].book.id").value(first.bookId()))
                .andExpect(jsonPath("$.data.books[1].readingSeconds").value(70))
                .andExpect(jsonPath("$.data.books[1].coinsEarned").value(10));

        openBook(auth, first.bookId());
        saveProgress(auth, first.bookId(), first.chapterId());
        recordReading(auth, 60);
        mockMvc.perform(get("/api/reading-stats")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalReadingSeconds").value(190))
                .andExpect(jsonPath("$.data.totalCoinsEarned").value(30))
                .andExpect(jsonPath("$.data.books[0].book.id").value(first.bookId()))
                .andExpect(jsonPath("$.data.books[0].readingSeconds").value(130))
                .andExpect(jsonPath("$.data.books[0].coinsEarned").value(20))
                .andExpect(jsonPath("$.data.books[0].lastReadAt").isNotEmpty());
    }

    @Test
    void readingWithoutProgressIsNotAttributedToBook() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;

        recordReading(auth, 60);
        mockMvc.perform(get("/api/reading-stats")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalReadingSeconds").value(0))
                .andExpect(jsonPath("$.data.totalCoinsEarned").value(0))
                .andExpect(jsonPath("$.data.todayReadingSeconds").value(60))
                .andExpect(jsonPath("$.data.bookCount").value(0));
    }

    @Test
    void readingStatsRequireLogin() throws Exception {
        mockMvc.perform(get("/api/reading-stats"))
                .andExpect(status().isUnauthorized());
    }

    private TestBook createBookWithChapter(String title) {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Book book = new Book();
        book.setTitle(title + " " + suffix);
        book.setLanguage("zh");
        book.setSource("TEST");
        book.setSourceId("stats-" + suffix);
        book = bookRepository.save(book);

        Chapter chapter = new Chapter();
        chapter.setBook(book);
        chapter.setChapterIndex(0);
        chapter.setTitle("第一章");
        chapter.setWordCount(100);
        chapter.setFilePath("books/test/chapter-0000.txt");
        chapter = chapterRepository.save(chapter);
        return new TestBook(book.getId(), chapter.getId());
    }

    private void saveProgress(String auth, long bookId, long chapterId) throws Exception {
        mockMvc.perform(put("/api/books/{bookId}/progress", bookId)
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"chapterId\":" + chapterId + ",\"pageIndex\":0}"))
                .andExpect(status().isOk());
        Thread.sleep(20);
    }

    private void openBook(String auth, long bookId) throws Exception {
        mockMvc.perform(get("/api/books/{bookId}/chapters", bookId)
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk());
        Thread.sleep(20);
    }

    private void recordReading(String auth, int seconds) throws Exception {
        mockMvc.perform(post("/api/rewards/reading")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seconds\":" + seconds + "}"))
                .andExpect(status().isOk());
        Thread.sleep(20);
    }

    private record TestBook(long bookId, long chapterId) {
    }
}
