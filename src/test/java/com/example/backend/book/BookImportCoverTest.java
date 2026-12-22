package com.example.backend.book;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class BookImportCoverTest {

    @Autowired
    private BookImportService importService;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @TempDir
    Path tempDir;

    @Test
    void infersCoverUrlFromDownloadedCoverFile() throws Exception {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String sourceId = "cover-" + suffix;
        Path texts = Files.createDirectories(tempDir.resolve("texts"));
        Files.writeString(texts.resolve(sourceId + ".txt"), """
                *** START OF THE PROJECT GUTENBERG EBOOK COVER TEST ***
                Chapter 1. Cover
                Cover test content.
                *** END OF THE PROJECT GUTENBERG EBOOK COVER TEST ***
                """, StandardCharsets.UTF_8);

        Path storageRoot = Paths.get("target/test-storage").toAbsolutePath().normalize();
        Path covers = Files.createDirectories(storageRoot.resolve("covers"));
        Files.write(covers.resolve(sourceId + ".jpg"), new byte[]{(byte) 0xFF, (byte) 0xD8});

        ImportBookSource source = new ImportBookSource();
        source.setSourceId(sourceId);
        source.setTitle("Cover Test " + suffix);
        source.setAuthors(List.of("Cover Author"));
        source.setTextFile("texts/" + sourceId + ".txt");
        Path catalog = tempDir.resolve("catalog.json");
        objectMapper.writeValue(catalog.toFile(), List.of(source));

        ImportSummary summary = importService.importCatalog(tempDir, storageRoot);

        assertThat(summary.imported()).isEqualTo(1);
        Book book = bookRepository.findBySourceAndSourceId("GUTENBERG", sourceId).orElseThrow();
        assertThat(book.getCoverUrl()).isEqualTo("/api/files/covers/" + sourceId + ".jpg");
    }
}
