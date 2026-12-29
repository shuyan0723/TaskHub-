package com.example.backend.ai.dto;

/**
 * AI 对话中识别出的可阅读书目。前端据此提供直达阅读器的入口。
 */
public record AiBookReference(
        Long id,
        String title,
        String author,
        String coverUrl
) {
}
