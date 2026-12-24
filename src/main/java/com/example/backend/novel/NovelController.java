package com.example.backend.novel;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.novel.dto.ChapterDetailResponse;
import com.example.backend.novel.dto.ChapterSummaryResponse;
import com.example.backend.novel.dto.CreateChapterRequest;
import com.example.backend.novel.dto.CreateNovelRequest;
import com.example.backend.novel.dto.NovelDetailResponse;
import com.example.backend.novel.dto.NovelSummaryResponse;
import com.example.backend.novel.dto.UpdateChapterRequest;
import com.example.backend.novel.dto.UpdateNovelRequest;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/novels")
@Tag(name = "我的小说", description = "用户创作小说、章节管理和作品热度")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class NovelController {

    private final NovelService novelService;

    public NovelController(NovelService novelService) {
        this.novelService = novelService;
    }

    @Operation(summary = "我的小说列表")
    @GetMapping("/mine")
    public ApiResponse<List<NovelSummaryResponse>> myNovels(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(novelService.myNovels(requireUser(loginUser)));
    }

    @Operation(summary = "小说广场")
    @GetMapping("/square")
    public ApiResponse<List<NovelSummaryResponse>> square(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(novelService.square(requireUser(loginUser)));
    }

    @Operation(summary = "新建小说")
    @PostMapping
    public ApiResponse<NovelSummaryResponse> create(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody CreateNovelRequest request) {
        return ApiResponse.ok(novelService.create(requireUser(loginUser), request));
    }

    @Operation(summary = "小说详情")
    @GetMapping("/{id}")
    public ApiResponse<NovelDetailResponse> detail(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id) {
        return ApiResponse.ok(novelService.detail(requireUser(loginUser), id));
    }

    @Operation(summary = "编辑小说")
    @PutMapping("/{id}")
    public ApiResponse<NovelSummaryResponse> update(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id,
            @Valid @RequestBody UpdateNovelRequest request) {
        return ApiResponse.ok(novelService.update(requireUser(loginUser), id, request));
    }

    @Operation(summary = "删除小说")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id) {
        novelService.delete(requireUser(loginUser), id);
        return ApiResponse.ok();
    }

    @Operation(summary = "点赞或取消点赞小说")
    @PostMapping("/{id}/like")
    public ApiResponse<NovelSummaryResponse> toggleLike(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id) {
        return ApiResponse.ok(novelService.toggleLike(requireUser(loginUser), id));
    }

    @Operation(summary = "新增章节")
    @PostMapping("/{id}/chapters")
    public ApiResponse<ChapterSummaryResponse> createChapter(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id,
            @Valid @RequestBody CreateChapterRequest request) {
        return ApiResponse.ok(novelService.createChapter(requireUser(loginUser), id, request));
    }

    @Operation(summary = "编辑章节")
    @PutMapping("/{id}/chapters/{chapterId}")
    public ApiResponse<ChapterSummaryResponse> updateChapter(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id,
            @PathVariable Long chapterId,
            @Valid @RequestBody UpdateChapterRequest request) {
        return ApiResponse.ok(
                novelService.updateChapter(requireUser(loginUser), id, chapterId, request));
    }

    @Operation(summary = "删除章节")
    @DeleteMapping("/{id}/chapters/{chapterId}")
    public ApiResponse<Void> deleteChapter(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id,
            @PathVariable Long chapterId) {
        novelService.deleteChapter(requireUser(loginUser), id, chapterId);
        return ApiResponse.ok();
    }

    @Operation(summary = "章节内容")
    @GetMapping("/{id}/chapters/{chapterId}")
    public ApiResponse<ChapterDetailResponse> chapter(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id,
            @PathVariable Long chapterId) {
        return ApiResponse.ok(novelService.chapter(requireUser(loginUser), id, chapterId));
    }

    private Long requireUser(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
