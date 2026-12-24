package com.example.backend.user.dto;

/**
 * AI 生成的头像预览：用户确认后才会替换为当前头像。
 */
public class AvatarPreviewResponse {

    private final String previewId;
    private final String previewUrl;

    public AvatarPreviewResponse(String previewId, String previewUrl) {
        this.previewId = previewId;
        this.previewUrl = previewUrl;
    }

    public String getPreviewId() {
        return previewId;
    }

    public String getPreviewUrl() {
        return previewUrl;
    }
}
