package com.example.backend.book;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.book.dto.BookResponse;
import com.example.backend.book.dto.ChapterContentResponse;
import com.example.backend.book.dto.ChapterSummaryResponse;
import com.example.backend.common.ApiResponse;
import com.example.backend.common.PageResponse;
import com.example.backend.config.OpenApiConfig;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/books")
@Tag(name = "书籍", description = "书籍列表、详情、章节")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class BookController {

    private final BookService bookService;

    public BookController(BookService bookService) {
        this.bookService = bookService;
    }

    @Operation(summary = "书籍列表")
    @GetMapping
    public ApiResponse<PageResponse<BookResponse>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sortDir) {
        return ApiResponse.ok(bookService.search(page, size, keyword, tag, language, sortBy, sortDir));
    }

    @Operation(summary = "书籍详情")
    @GetMapping("/{id}")
    public ApiResponse<BookResponse> get(@PathVariable Long id) {
        return ApiResponse.ok(bookService.getBook(id));
    }

    @Operation(summary = "章节目录")
    @GetMapping("/{id}/chapters")
    public ApiResponse<List<ChapterSummaryResponse>> chapters(@PathVariable Long id) {
        return ApiResponse.ok(bookService.getChapters(id));
    }

    @Operation(summary = "章节正文")
    @GetMapping("/{id}/chapters/{chapterId}")
    public ApiResponse<ChapterContentResponse> chapterContent(@PathVariable Long id,
                                                              @PathVariable Long chapterId) {
        return ApiResponse.ok(bookService.getChapterContent(id, chapterId));
    }
}
