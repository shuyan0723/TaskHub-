package com.example.backend.ai.dto;

public record AiChatResponse(String reply, boolean fallback, Long conversationId) {
}
