package com.example.backend.user.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * 确认使用某个 AI 头像预览。
 */
public class AvatarPreviewConfirmRequest {

    @NotBlank(message = "预览头像不能为空")
    private String previewId;

    public String getPreviewId() {
        return previewId;
    }

    public void setPreviewId(String previewId) {
        this.previewId = previewId;
    }
}
