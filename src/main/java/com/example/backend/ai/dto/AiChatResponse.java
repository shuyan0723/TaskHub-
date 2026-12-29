package com.example.backend.ai.dto;

import java.util.List;

public record AiChatResponse(
        String reply,
        boolean fallback,
        Long conversationId,
        List<AiBookReference> books
) {
}
