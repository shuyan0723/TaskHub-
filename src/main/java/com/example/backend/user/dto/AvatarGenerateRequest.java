package com.example.backend.user.dto;

import jakarta.validation.constraints.Size;

/**
 * AI 头像生成请求：prompt 可选，留空时根据书架阅读喜好自动生成。
 */
public class AvatarGenerateRequest {

    @Size(max = 200, message = "头像提示词不能超过 200 字")
    private String prompt;

    public String getPrompt() {
        return prompt;
    }

    public void setPrompt(String prompt) {
        this.prompt = prompt;
    }
}
