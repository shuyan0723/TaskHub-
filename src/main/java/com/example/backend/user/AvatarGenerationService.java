package com.example.backend.user;

import org.springframework.stereotype.Service;

import com.example.backend.user.dto.UserResponse;

/**
 * 根据用户阅读喜好生成 AI 头像并保存为当前头像。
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

    public UserResponse generate(Long userId, String customPrompt) {
        String prompt = avatarPromptService.buildPrompt(userId, customPrompt);
        byte[] image = avatarImageClient.generate(prompt);
        return avatarStorageService.saveGenerated(userId, image);
    }
}
