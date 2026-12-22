package com.example.backend.shelf;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;
import com.example.backend.shelf.dto.ReadingProgressResponse;
import com.example.backend.shelf.dto.ReadingHistoryResponse;
import com.example.backend.shelf.dto.ShelfItemResponse;
import com.example.backend.shelf.dto.UpdateProgressRequest;
import com.example.backend.shelf.dto.UpdateShelfRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
@Tag(name = "书架与进度", description = "书架状态、阅读进度")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class ShelfController {

    private final ShelfService shelfService;

    public ShelfController(ShelfService shelfService) {
        this.shelfService = shelfService;
    }

    @Operation(summary = "书架列表")
    @GetMapping("/shelf")
    public ApiResponse<List<ShelfItemResponse>> list(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @RequestParam(required = false) ShelfStatus status) {
        return ApiResponse.ok(shelfService.list(requireUser(loginUser), status));
    }

    @Operation(summary = "查询某本书是否在书架")
    @GetMapping("/shelf/{bookId}")
    public ApiResponse<ShelfItemResponse> get(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long bookId) {
        return ApiResponse.ok(shelfService.getItem(requireUser(loginUser), bookId));
    }

    @Operation(summary = "加入书架或修改书架状态")
    @PutMapping("/shelf/{bookId}")
    public ApiResponse<ShelfItemResponse> setStatus(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long bookId,
            @RequestBody UpdateShelfRequest request) {
        return ApiResponse.ok(shelfService.setStatus(requireUser(loginUser), bookId, request.getStatus()));
    }

    @Operation(summary = "移出书架")
    @DeleteMapping("/shelf/{bookId}")
    public ApiResponse<Void> remove(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long bookId) {
        shelfService.remove(requireUser(loginUser), bookId);
        return ApiResponse.ok();
    }

    @Operation(summary = "获取阅读进度")
    @GetMapping("/books/{bookId}/progress")
    public ApiResponse<ReadingProgressResponse> progress(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long bookId) {
        return ApiResponse.ok(shelfService.getProgress(requireUser(loginUser), bookId));
    }

    @Operation(summary = "保存阅读进度")
    @PutMapping("/books/{bookId}/progress")
    public ApiResponse<ReadingProgressResponse> saveProgress(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long bookId,
            @Valid @RequestBody UpdateProgressRequest request) {
        return ApiResponse.ok(shelfService.saveProgress(
                requireUser(loginUser), bookId, request.getChapterId(), request.getPageIndex()));
    }

    @Operation(summary = "阅读历史")
    @GetMapping("/reading-history")
    public ApiResponse<List<ReadingHistoryResponse>> history(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(shelfService.listHistory(requireUser(loginUser)));
    }

    private Long requireUser(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
