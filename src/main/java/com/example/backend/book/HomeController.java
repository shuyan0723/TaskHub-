package com.example.backend.book;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.book.dto.BookResponse;
import com.example.backend.book.dto.HomeResponse;
import com.example.backend.common.ApiResponse;
import com.example.backend.common.PageResponse;
import com.example.backend.config.OpenApiConfig;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/home")
@Tag(name = "首页", description = "首页推荐流")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class HomeController {

    private final BookService bookService;

    public HomeController(BookService bookService) {
        this.bookService = bookService;
    }

    @Operation(summary = "首页数据")
    @GetMapping
    public ApiResponse<HomeResponse> home(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String keyword) {
        PageResponse<BookResponse> recommendations =
                bookService.homeFeed(page, size, tag, language, keyword);
        return ApiResponse.ok(new HomeResponse(List.of(), recommendations));
    }
}
