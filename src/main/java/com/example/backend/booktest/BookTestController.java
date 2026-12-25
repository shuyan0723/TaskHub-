package com.example.backend.booktest;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.booktest.dto.BookTestRequest;
import com.example.backend.booktest.dto.BookTestResultResponse;
import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/book-test")
@Tag(name = "测测你适合读什么书", description = "5 张卡片选书测试")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class BookTestController {

    private final BookTestService bookTestService;

    public BookTestController(BookTestService bookTestService) {
        this.bookTestService = bookTestService;
    }

    @Operation(summary = "根据测试选项推荐书籍")
    @PostMapping("/recommend")
    public ApiResponse<BookTestResultResponse> recommend(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody BookTestRequest request) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(bookTestService.recommend(request));
    }
}
