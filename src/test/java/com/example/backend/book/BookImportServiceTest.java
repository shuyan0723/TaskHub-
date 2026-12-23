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

    @Test
    void convertsChineseMetadataAndContentToSimplified() throws Exception {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String sourceId = "zh-" + suffix;
        Path texts = Files.createDirectories(tempDir.resolve("texts"));
        String content = """
                *** START OF THE PROJECT GUTENBERG EBOOK ZH TEST ***
                Chapter 1. 開始
                這是繁體中文的測試內容，內容需要轉成簡體字。 %s
                *** END OF THE PROJECT GUTENBERG EBOOK ZH TEST ***
                """.formatted("繁體內容 ".repeat(20));
        Files.writeString(texts.resolve(sourceId + ".txt"), content, StandardCharsets.UTF_8);

        ImportBookSource source = new ImportBookSource();
        source.setSourceId(sourceId);
        source.setTitle("繁體書名 " + suffix);
        source.setAuthors(List.of("繁體作者"));
        source.setSubjects(List.of("中國文學"));
        source.setDescription("繁體簡介");
        source.setLanguage("zh");
        source.setTextFile("texts/" + sourceId + ".txt");
        Path catalog = tempDir.resolve("catalog.json");
        objectMapper.writeValue(catalog.toFile(), List.of(source));

        Path storageRoot = Paths.get("target/test-storage").toAbsolutePath().normalize();
        ImportSummary summary = importService.importCatalog(tempDir, storageRoot);

        assertThat(summary.imported()).isEqualTo(1);
        Book book = bookRepository.findBySourceAndSourceId("GUTENBERG", sourceId).orElseThrow();
        assertThat(book.getTitle()).isEqualTo("繁体书名 " + suffix);
        assertThat(book.getDescription()).isEqualTo("繁体简介");
        assertThat(book.getAuthors()).extracting(Author::getName).containsExactly("繁体作者");
        assertThat(book.getTags()).extracting(Tag::getName).contains("中国文学");

        List<Chapter> chapters = chapterRepository.findByBookIdOrderByChapterIndexAsc(book.getId());
        assertThat(chapters).isNotEmpty();
        assertThat(Files.readString(storageRoot.resolve(chapters.get(0).getFilePath())))
                .contains("这是繁体中文的测试内容")
                .doesNotContain("繁體");
    }

    @Test
    void chineseFallbackDescriptionDropsGutenbergMetadata() throws Exception {
        String sourceId = "zh-fallback-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Path texts = Files.createDirectories(tempDir.resolve("texts"));
        String content = """
                *** START OF THE PROJECT GUTENBERG EBOOK ZH FALLBACK ***
                Title: Shi Yi Ji
                Author: Wang Jia
                这是中文正文内容，用来测试缺少专门简介时不会把英文元数据带进书籍简介。%s
                *** END OF THE PROJECT GUTENBERG EBOOK ZH FALLBACK ***
                """.formatted("中文正文内容 ".repeat(20));
        Files.writeString(texts.resolve(sourceId + ".txt"), content, StandardCharsets.UTF_8);

        ImportBookSource source = new ImportBookSource();
        source.setSourceId(sourceId);
        source.setTitle("拾遗记测试");
        source.setAuthors(List.of("王嘉"));
        source.setLanguage("zh");
        source.setTextFile("texts/" + sourceId + ".txt");
        Path catalog = tempDir.resolve("catalog.json");
        objectMapper.writeValue(catalog.toFile(), List.of(source));

        Path storageRoot = Paths.get("target/test-storage").toAbsolutePath().normalize();
        ImportSummary summary = importService.importCatalog(tempDir, storageRoot);

        assertThat(summary.imported()).isEqualTo(1);
        Book book = bookRepository.findBySourceAndSourceId("GUTENBERG", sourceId).orElseThrow();
        assertThat(book.getDescription())
                .contains("这是中文正文内容")
                .doesNotContain("Title:")
                .doesNotContain("Author:");
    }
}
