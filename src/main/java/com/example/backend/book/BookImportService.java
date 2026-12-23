package com.example.backend.book;

import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CharsetDecoder;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.GZIPInputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * 从本地导入目录读取 catalog.json 和文本，写入书籍、章节和正文文件。
 *
 * <p>导入目录结构：</p>
 * <pre>
 * .local/import/catalog.json
 * .local/import/texts/1342.txt
 * </pre>
 */
@Service
public class BookImportService {

    private static final Logger log = LoggerFactory.getLogger(BookImportService.class);

    private static final String SOURCE = "GUTENBERG";
    private static final String SOURCE_PREFIX = "gutenberg-";

    private final BookRepository bookRepository;
    private final AuthorRepository authorRepository;
    private final TagRepository tagRepository;
    private final ChapterRepository chapterRepository;
    private final BookTextParser parser;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    public BookImportService(BookRepository bookRepository,
                             AuthorRepository authorRepository,
                             TagRepository tagRepository,
                             ChapterRepository chapterRepository,
                             BookTextParser parser,
                             ObjectMapper objectMapper,
                             PlatformTransactionManager transactionManager) {
        this.bookRepository = bookRepository;
        this.authorRepository = authorRepository;
        this.tagRepository = tagRepository;
        this.chapterRepository = chapterRepository;
        this.parser = parser;
        this.objectMapper = objectMapper;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public ImportSummary importCatalog(Path importDir, Path storageRoot) {
        Path normalizedImportDir = importDir.toAbsolutePath().normalize();
        Path normalizedStorageRoot = storageRoot.toAbsolutePath().normalize();
        Path catalogPath = normalizedImportDir.resolve("catalog.json").normalize();
        if (!catalogPath.startsWith(normalizedImportDir)) {
            throw new IllegalArgumentException("非法 catalog 路径");
        }

        List<ImportBookSource> sources;
        try {
            sources = objectMapper.readValue(
                    catalogPath.toFile(),
                    new TypeReference<List<ImportBookSource>>() {
                    }
            );
        } catch (IOException ex) {
            throw new IllegalStateException("读取导入目录 catalog.json 失败: " + catalogPath, ex);
        }

        int imported = 0;
        int skipped = 0;
        int failed = 0;

        for (ImportBookSource source : sources) {
            if (source.getSourceId() == null || source.getSourceId().isBlank()) {
                failed++;
                log.warn("跳过缺少 sourceId 的书籍");
                continue;
            }
            if (bookRepository.existsBySourceAndSourceId(SOURCE, source.getSourceId())) {
                skipped++;
                continue;
            }

            try {
                Path textFile = resolveTextFile(normalizedImportDir, source.getTextFile());
                ParsedBook parsed = parser.parse(ChineseTextNormalizer.toSimplified(readText(textFile)));
                String description = descriptionFor(source, parsed);

                transactionTemplate.executeWithoutResult(status ->
                        persistBook(source, parsed, description, normalizedStorageRoot));

                imported++;
                if (imported % 25 == 0) {
                    log.info("Book import progress: imported={} skipped={} failed={}", imported, skipped, failed);
                }
            } catch (Exception ex) {
                failed++;
                log.warn("Import failed for sourceId={} title={}: {}",
                        source.getSourceId(), source.getTitle(), ex.getMessage());
            }
        }

        if (failed > 0) {
            log.warn("Book import finished with failures: total={} imported={} skipped={} failed={}",
                    sources.size(), imported, skipped, failed);
        } else {
            log.info("Book import finished: total={} imported={} skipped={} failed={}",
                    sources.size(), imported, skipped, failed);
        }
        return new ImportSummary(sources.size(), imported, skipped, failed);
    }

    private void persistBook(ImportBookSource source, ParsedBook parsed,
                             String description, Path storageRoot) {
        if (bookRepository.existsBySourceAndSourceId(SOURCE, source.getSourceId())) {
            return;
        }

        String safeId = safeSegment(source.getSourceId());
        String coverUrl = source.getCoverUrl();
        if (coverUrl == null || coverUrl.isBlank()) {
            Path coverFile = storageRoot.resolve("covers")
                    .resolve(safeId + ".jpg")
                    .normalize();
            if (coverFile.startsWith(storageRoot) && Files.isRegularFile(coverFile)) {
                coverUrl = "/api/files/covers/" + coverFile.getFileName();
            }
        }

        Book book = new Book();
        book.setTitle(limit(ChineseTextNormalizer.cleanDisplayTitle(
                blankToDefault(source.getTitle(), "Untitled")), 255));
        book.setDescription(description);
        book.setCoverUrl(limit(coverUrl, 500));
        book.setLanguage(limit(blankToDefault(source.getLanguage(), "en"), 20));
        book.setWordCount(parsed.wordCount());
        book.setSource(SOURCE);
        book.setSourceId(limit(source.getSourceId(), 64));
        book.setSourceUrl("https://www.gutenberg.org/ebooks/" + source.getSourceId());
        book.setLicense("Public Domain");

        addAuthors(book, source.getAuthors());
        addTags(book, source);
        bookRepository.saveAndFlush(book);

        Path bookDir = storageRoot.resolve("books").resolve(SOURCE_PREFIX + safeId).normalize();
        if (!bookDir.startsWith(storageRoot)) {
            throw new IllegalArgumentException("非法书籍存储路径");
        }
        try {
            Files.createDirectories(bookDir);
        } catch (IOException ex) {
            throw new IllegalStateException("创建书籍目录失败: " + bookDir, ex);
        }

        List<Chapter> chapters = new ArrayList<>();
        for (int i = 0; i < parsed.chapters().size(); i++) {
            ParsedChapter parsedChapter = parsed.chapters().get(i);
            String fileName = String.format("chapter-%04d.txt", i);
            Path file = bookDir.resolve(fileName);
            try {
                Files.writeString(file, parsedChapter.content(), StandardCharsets.UTF_8);
            } catch (IOException ex) {
                throw new IllegalStateException("写入章节文件失败: " + file, ex);
            }

            Chapter chapter = new Chapter();
            chapter.setBook(book);
            chapter.setChapterIndex(i);
            chapter.setTitle(limit(parsedChapter.title(), 255));
            chapter.setWordCount(parser.countWords(parsedChapter.content()));
            chapter.setFilePath(storageRoot.relativize(file).toString().replace('\\', '/'));
            chapters.add(chapter);
        }
        chapterRepository.saveAll(chapters);
    }

    private void addAuthors(Book book, List<String> names) {
        Set<String> unique = new LinkedHashSet<>();
        if (names != null) {
            for (String name : names) {
                String value = limit(clean(ChineseTextNormalizer.toSimplified(name)), 255);
                if (value != null && !value.isBlank()) {
                    unique.add(value);
                }
            }
        }
        for (String name : unique) {
            Author author = authorRepository.findByName(name)
                    .orElseGet(() -> authorRepository.save(new Author(name)));
            book.getAuthors().add(author);
        }
    }

    private void addTags(Book book, ImportBookSource source) {
        Set<String> unique = new LinkedHashSet<>();
        List<String> candidates = new ArrayList<>();
        candidates.addAll(source.getBookshelves());
        candidates.addAll(source.getSubjects());
        for (String candidate : candidates) {
            String value = limit(clean(ChineseTextNormalizer.toSimplified(candidate)), 255);
            if (value != null && !value.isBlank()) {
                unique.add(value);
            }
            if (unique.size() >= 12) {
                break;
            }
        }
        for (String name : unique) {
            Tag tag = tagRepository.findByName(name)
                    .orElseGet(() -> tagRepository.save(new Tag(name)));
            book.getTags().add(tag);
        }
    }

    private String descriptionFor(ImportBookSource source, ParsedBook parsed) {
        if (source.getDescription() != null && !source.getDescription().isBlank()) {
            return limit(ChineseTextNormalizer.toSimplified(source.getDescription().trim()), 2000);
        }
        String body = parsed.chapters().isEmpty()
                ? parsed.cleanText()
                : parsed.chapters().get(0).content();
        String excerpt = parser.excerpt(body, 320);
        if (source.getLanguage() != null && source.getLanguage().toLowerCase().startsWith("zh")) {
            return cleanChineseDescription(excerpt);
        }
        return excerpt;
    }

    /**
     * 中文书缺少专门简介时，章节开头常带 Gutenberg 的英文书名/作者/制作人员信息。
     * 从第一段中文正文开始截取，避免详情页出现英文元数据；没有足够中文时使用中文兜底简介。
     */
    private String cleanChineseDescription(String text) {
        Matcher matcher = Pattern.compile("[\\u4e00-\\u9fff]{2,}").matcher(text);
        if (!matcher.find()) {
            return "这是一部中文公版作品，可在书库中阅读。";
        }
        String candidate = text.substring(matcher.start())
                .replaceAll("[A-Za-z]+", " ")
                .replaceAll("\\s+", " ")
                .replaceAll("^[:：,，.。;；\\-–—\\s]+", "");
        if (candidate.replaceAll("[^\\u4e00-\\u9fff]", "").length() < 60) {
            return "这是一部中文公版作品，可在书库中阅读。";
        }
        return limit(candidate.trim(), 600);
    }

    private Path resolveTextFile(Path importDir, String textFile) {
        if (textFile == null || textFile.isBlank()) {
            throw new IllegalArgumentException("textFile 为空");
        }
        Path resolved = importDir.resolve(textFile).normalize();
        if (!resolved.startsWith(importDir) || !Files.isRegularFile(resolved)) {
            throw new IllegalArgumentException("文本文件不存在或路径非法: " + textFile);
        }
        return resolved;
    }

    /**
     * Gutenberg 的大部分文本是 UTF-8，但少数旧文本是 Latin-1/Windows-1252；
     * 严格 UTF-8 解码失败时回退，避免因为编码问题漏掉整本书。
     */
    private String readText(Path path) throws IOException {
        byte[] bytes = Files.readAllBytes(path);
        if (bytes.length >= 2 && bytes[0] == 0x1f && (bytes[1] & 0xff) == 0x8b) {
            try (GZIPInputStream gzip = new GZIPInputStream(new ByteArrayInputStream(bytes))) {
                bytes = gzip.readAllBytes();
            }
        }
        CharsetDecoder decoder = StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT);
        try {
            return decoder.decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException ex) {
            return new String(bytes, Charset.forName("windows-1252"));
        }
    }

    private String safeSegment(String value) {
        return value.replaceAll("[^A-Za-z0-9_-]", "_");
    }

    private String clean(String value) {
        if (value == null) {
            return null;
        }
        return value.replaceAll("\\s+", " ").trim();
    }

    private String blankToDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private String limit(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
