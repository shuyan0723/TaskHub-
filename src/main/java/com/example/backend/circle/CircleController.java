package com.example.backend.circle;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.circle.dto.CircleCommentResponse;
import com.example.backend.circle.dto.CirclePostResponse;
import com.example.backend.circle.dto.CreateCommentRequest;
import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/circle")
@Tag(name = "圈子", description = "读书社区帖子与评论")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class CircleController {

    private final CircleService circleService;

    public CircleController(CircleService circleService) {
        this.circleService = circleService;
    }

    @Operation(summary = "圈子帖子列表")
    @GetMapping("/posts")
    public ApiResponse<PageResponse<CirclePostResponse>> listPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(circleService.listPosts(page, size));
    }

    @Operation(summary = "圈子帖子详情")
    @GetMapping("/posts/{postId}")
    public ApiResponse<CirclePostResponse> getPost(@PathVariable Long postId) {
        return ApiResponse.ok(circleService.getPost(postId));
    }

    @Operation(summary = "帖子评论列表")
    @GetMapping("/posts/{postId}/comments")
    public ApiResponse<List<CircleCommentResponse>> listComments(@PathVariable Long postId) {
        return ApiResponse.ok(circleService.listComments(postId));
    }

    @Operation(summary = "发表评论")
    @PostMapping("/posts/{postId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CircleCommentResponse> addComment(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long postId,
            @Valid @RequestBody CreateCommentRequest request) {
        return ApiResponse.ok(circleService.addComment(requireUser(loginUser), postId, request));
    }

    private Long requireUser(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
