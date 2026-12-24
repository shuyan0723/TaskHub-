package com.example.backend.user;

import org.springframework.stereotype.Service;

import com.example.backend.user.dto.AvatarPreviewResponse;
import com.example.backend.user.dto.UserResponse;

/**
 * 根据用户提示词或阅读喜好生成 AI 头像预览，用户确认后再替换当前头像。
 */
@Service
public class AvatarGenerationService {

    private final AvatarPromptService avatarPromptService;
    private final AvatarImageClient avatarImageClient;
    private final AvatarStorageService avatarStorageService;

    public AvatarGenerationService(AvatarPromptService avatarPromptService,
                                   AvatarImageClient avatarImageClient,
                                   AvatarStorageService avatarStorageService) {
        this.avatarPromptService = avatarPromptService;
        this.avatarImageClient = avatarImageClient;
        this.avatarStorageService = avatarStorageService;
    }

    public AvatarPreviewResponse generatePreview(Long userId, String customPrompt) {
        String prompt = avatarPromptService.buildPrompt(userId, customPrompt);
        byte[] image = avatarImageClient.generate(prompt);
        return avatarStorageService.savePreview(userId, image);
    }

    public UserResponse confirm(Long userId, String previewId) {
        return avatarStorageService.applyPreview(userId, previewId);
    }
}
