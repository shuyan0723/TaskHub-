package com.example.backend.book;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayOutputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.zip.GZIPOutputStream;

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
class BookImportServiceTest {

    @Autowired
    private BookImportService importService;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @TempDir
    Path tempDir;

    @Test
    void importsBookWithMetadataChaptersAndFiles() throws Exception {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String sourceId = "import-" + suffix;
        String title = "Import Test " + suffix;
        Path texts = Files.createDirectories(tempDir.resolve("texts"));
        Path textFile = texts.resolve(sourceId + ".txt");
        Files.writeString(textFile, """
                *** START OF THE PROJECT GUTENBERG EBOOK IMPORT TEST ***
                Chapter 1. One
                This is the first chapter content for the import test. %s
                Chapter 2. Two
                This is the second chapter content for the import test. %s
                *** END OF THE PROJECT GUTENBERG EBOOK IMPORT TEST ***
                """.formatted("one ".repeat(30), "two ".repeat(30)), StandardCharsets.UTF_8);

        ImportBookSource source = new ImportBookSource();
        source.setSourceId(sourceId);
        source.setTitle(title);
        source.setAuthors(List.of("Author A", "Author B"));
        source.setLanguage("en");
        source.setSubjects(List.of("Fiction", "Test Tag"));
        source.setBookshelves(List.of("Test Shelf"));
        source.setTextFile("texts/" + sourceId + ".txt");
        source.setSourceId(sourceId);
        Path catalog = tempDir.resolve("catalog.json");
        objectMapper.writeValue(catalog.toFile(), List.of(source));

        Path storageRoot = Paths.get("target/test-storage").toAbsolutePath().normalize();
        ImportSummary first = importService.importCatalog(tempDir, storageRoot);

        assertThat(first.total()).isEqualTo(1);
        assertThat(first.imported()).isEqualTo(1);
        assertThat(first.failed()).isZero();

        Book book = bookRepository.findBySourceAndSourceId("GUTENBERG", sourceId).orElseThrow();
        assertThat(book.getTitle()).isEqualTo(title);
        assertThat(book.getAuthors()).extracting(Author::getName).containsExactlyInAnyOrder("Author A", "Author B");
        assertThat(book.getTags()).extracting(Tag::getName).contains("Fiction", "Test Shelf");

        List<Chapter> chapters = chapterRepository.findByBookIdOrderByChapterIndexAsc(book.getId());
        assertThat(chapters).hasSize(2);
        assertThat(chapters.get(0).getTitle()).isEqualTo("Chapter 1. One");
        assertThat(chapters.get(1).getTitle()).isEqualTo("Chapter 2. Two");
        assertThat(Files.readString(storageRoot.resolve(chapters.get(0).getFilePath())))
                .contains("first chapter content");

        ImportSummary second = importService.importCatalog(tempDir, storageRoot);
        assertThat(second.skipped()).isEqualTo(1);
        assertThat(second.failed()).isZero();
    }

    @Test
    void importsLegacyWindows1252Text() throws Exception {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String sourceId = "latin-" + suffix;
        Path texts = Files.createDirectories(tempDir.resolve("texts"));
        String content = "*** START OF THE PROJECT GUTENBERG EBOOK LEGACY ***\n"
                + "Chapter 1. Café\n"
                + "Café résumé naïve façade. ".repeat(20) + "\n"
                + "*** END OF THE PROJECT GUTENBERG EBOOK LEGACY ***\n";
        Files.write(texts.resolve(sourceId + ".txt"),
                content.getBytes(Charset.forName("windows-1252")));

        ImportBookSource source = new ImportBookSource();
        source.setSourceId(sourceId);
        source.setTitle("Legacy Encoding " + suffix);
        source.setAuthors(List.of("Legacy Author"));
        source.setTextFile("texts/" + sourceId + ".txt");
        Path catalog = tempDir.resolve("catalog.json");
        objectMapper.writeValue(catalog.toFile(), List.of(source));

        ImportSummary summary = importService.importCatalog(
                tempDir, Paths.get("target/test-storage").toAbsolutePath().normalize());

        assertThat(summary.imported()).isEqualTo(1);
        assertThat(summary.failed()).isZero();
        assertThat(bookRepository.findBySourceAndSourceId("GUTENBERG", sourceId)).isPresent();
    }

    @Test
    void importsGzipCompressedGutenbergText() throws Exception {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String sourceId = "gzip-" + suffix;
        Path texts = Files.createDirectories(tempDir.resolve("texts"));
        String content = "*** START OF THE PROJECT GUTENBERG EBOOK GZIP ***\n"
                + "Chapter 1. Compressed\n"
                + "Compressed chapter content. ".repeat(20) + "\n"
                + "*** END OF THE PROJECT GUTENBERG EBOOK GZIP ***\n";
        ByteArrayOutputStream compressed = new ByteArrayOutputStream();
        try (GZIPOutputStream gzip = new GZIPOutputStream(compressed)) {
            gzip.write(content.getBytes(StandardCharsets.UTF_8));
        }
        Files.write(texts.resolve(sourceId + ".txt"), compressed.toByteArray());

        ImportBookSource source = new ImportBookSource();
        source.setSourceId(sourceId);
        source.setTitle("Gzip Book " + suffix);
        source.setAuthors(List.of("Gzip Author"));
        source.setTextFile("texts/" + sourceId + ".txt");
        Path catalog = tempDir.resolve("catalog.json");
        objectMapper.writeValue(catalog.toFile(), List.of(source));

        ImportSummary summary = importService.importCatalog(
                tempDir, Paths.get("target/test-storage").toAbsolutePath().normalize());

        assertThat(summary.imported()).isEqualTo(1);
        assertThat(summary.failed()).isZero();
        Book book = bookRepository.findBySourceAndSourceId("GUTENBERG", sourceId).orElseThrow();
        assertThat(chapterRepository.findByBookIdOrderByChapterIndexAsc(book.getId()))
                .allSatisfy(chapter -> assertThat(chapter.getWordCount()).isNotNull());
    }
}
