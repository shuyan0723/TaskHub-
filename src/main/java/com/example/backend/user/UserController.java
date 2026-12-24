package com.example.backend.user;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;
import com.example.backend.user.dto.AvatarGenerateRequest;
import com.example.backend.user.dto.AvatarPreviewConfirmRequest;
import com.example.backend.user.dto.AvatarPreviewResponse;
import com.example.backend.user.dto.UserResponse;
import com.example.backend.user.dto.UpdateProfileRequest;
import com.example.backend.user.dto.ChangePasswordRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * 当前登录用户信息。
 */
@RestController
@RequestMapping("/api/users")
@Tag(name = "用户", description = "当前登录用户信息")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class UserController {

    private final UserService userService;
    private final AvatarStorageService avatarStorageService;
    private final AvatarGenerationService avatarGenerationService;

    public UserController(UserService userService,
                          AvatarStorageService avatarStorageService,
                          AvatarGenerationService avatarGenerationService) {
        this.userService = userService;
        this.avatarStorageService = avatarStorageService;
        this.avatarGenerationService = avatarGenerationService;
    }

    @Operation(summary = "获取当前登录用户")
    @GetMapping("/me")
    public ApiResponse<UserResponse> me(@Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(userService.getMe(loginUser.getUserId()));
    }

    @Operation(summary = "更新当前用户资料")
    @RequestMapping(value = "/me", method = {RequestMethod.PUT, RequestMethod.PATCH})
    public ApiResponse<UserResponse> updateMe(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody UpdateProfileRequest request) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(userService.updateProfile(loginUser.getUserId(), request));
    }

    @Operation(summary = "修改当前用户密码")
    @PutMapping("/me/password")
    public ApiResponse<Void> changePassword(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody ChangePasswordRequest request) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        userService.changePassword(loginUser.getUserId(), request);
        return ApiResponse.ok();
    }

    @Operation(summary = "上传当前用户头像")
    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<UserResponse> uploadAvatar(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @RequestParam("file") MultipartFile file) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(avatarStorageService.upload(loginUser.getUserId(), file));
    }

    @Operation(summary = "根据提示词或阅读喜好生成 AI 头像")
    @PostMapping("/me/avatar/ai")
    public ApiResponse<AvatarPreviewResponse> generateAvatar(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody(required = false) AvatarGenerateRequest request) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        String prompt = request == null ? null : request.getPrompt();
        return ApiResponse.ok(avatarGenerationService.generatePreview(loginUser.getUserId(), prompt));
    }

    @Operation(summary = "确认使用 AI 生成的头像预览")
    @PostMapping("/me/avatar/ai/confirm")
    public ApiResponse<UserResponse> confirmAvatar(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody AvatarPreviewConfirmRequest request) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(avatarGenerationService.confirm(loginUser.getUserId(), request.getPreviewId()));
    }
}
