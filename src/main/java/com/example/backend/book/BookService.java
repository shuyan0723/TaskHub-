package com.example.backend.book;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.book.dto.BookResponse;
import com.example.backend.book.dto.ChapterContentResponse;
import com.example.backend.book.dto.ChapterSummaryResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;

@Service
public class BookService {

    private static final Logger log = LoggerFactory.getLogger(BookService.class);
    private static final Set<String> SORT_FIELDS = Set.of("createdAt", "title", "wordCount");

    private final BookRepository bookRepository;
    private final ChapterRepository chapterRepository;
    private final Path storageRoot;

    public BookService(BookRepository bookRepository,
                       ChapterRepository chapterRepository,
                       @Value("${bookhub.storage.root:.local/storage}") String storageRoot) {
        this.bookRepository = bookRepository;
        this.chapterRepository = chapterRepository;
        this.storageRoot = Paths.get(storageRoot).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public PageResponse<BookResponse> search(int page, int size, String keyword, String tag,
                                             String language, String sortBy, String sortDir) {
        validatePage(page, size);
        String sortField = validateSortBy(sortBy);
        Sort.Direction direction = validateSortDir(sortDir);

        Page<Book> result = bookRepository.findAll(
                BookSpecifications.filter(keyword, tag, language),
                PageRequest.of(page, size, Sort.by(direction, sortField))
        );
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public BookResponse getBook(Long id) {
        return toResponse(findBook(id));
    }

    @Transactional(readOnly = true)
    public PageResponse<BookResponse> homeFeed(
            int page, int size, String tag, String language, String keyword) {
        validatePage(page, size);
        String normalizedTag = tag == null || tag.isBlank() ? null : tag.trim();
        String normalizedLanguage = language == null || language.isBlank() ? null : language.trim().toLowerCase();
        String normalizedKeyword = keyword == null || keyword.isBlank() ? null : keyword.trim();
        Page<Book> result = bookRepository.findHomeFeed(
                normalizedTag, normalizedLanguage, normalizedKeyword, PageRequest.of(page, size));
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public List<ChapterSummaryResponse> getChapters(Long bookId) {
        findBook(bookId);
        return chapterRepository.findByBookIdOrderByChapterIndexAsc(bookId).stream()
                .map(chapter -> new ChapterSummaryResponse(
                        chapter.getId(),
                        chapter.getChapterIndex(),
                        chapter.getTitle(),
                        chapter.getWordCount()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public ChapterContentResponse getChapterContent(Long bookId, Long chapterId) {
        findBook(bookId);
        Chapter chapter = chapterRepository.findByIdAndBookId(chapterId, bookId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "章节不存在"));

        Path file = storageRoot.resolve(chapter.getFilePath()).normalize();
        if (!file.startsWith(storageRoot) || !Files.isRegularFile(file)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "章节正文不存在");
        }
        try {
            String content = Files.readString(file, StandardCharsets.UTF_8);
            return new ChapterContentResponse(
                    chapter.getId(),
                    chapter.getChapterIndex(),
                    chapter.getTitle(),
                    content
            );
        } catch (IOException ex) {
            log.error("Failed to read chapter file {}", file, ex);
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "读取章节正文失败");
        }
    }

    private Book findBook(Long id) {
        return bookRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "书籍不存在"));
    }

    private BookResponse toResponse(Book book) {
        List<String> authors = book.getAuthors().stream()
                .map(Author::getName)
                .sorted()
                .toList();
        List<String> tags = book.getTags().stream()
                .map(Tag::getName)
                .sorted()
                .toList();
        long chapterCount = chapterRepository.countByBookId(book.getId());
        return new BookResponse(
                book.getId(),
                book.getTitle(),
                book.getDescription(),
                book.getCoverUrl(),
                book.getLanguage(),
                book.getWordCount(),
                authors,
                tags,
                chapterCount,
                book.getSource(),
                book.getSourceId(),
                book.getSourceUrl(),
                book.getLicense(),
                book.getCreatedAt()
        );
    }

    private void validatePage(int page, int size) {
        if (page < 0) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "页码必须大于等于 0");
        }
        if (size < 1 || size > 100) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "每页数量需在 1-100 之间");
        }
    }

    private String validateSortBy(String sortBy) {
        String value = (sortBy == null || sortBy.isBlank()) ? "createdAt" : sortBy.trim();
        if (!SORT_FIELDS.contains(value)) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "不支持的排序字段");
        }
        return value;
    }

    private Sort.Direction validateSortDir(String sortDir) {
        String value = (sortDir == null || sortDir.isBlank()) ? "desc" : sortDir.trim();
        if ("asc".equalsIgnoreCase(value)) {
            return Sort.Direction.ASC;
        }
        if ("desc".equalsIgnoreCase(value)) {
            return Sort.Direction.DESC;
        }
        throw new BusinessException(ErrorCode.VALIDATION_ERROR, "排序方向只能是 asc 或 desc");
    }
}
