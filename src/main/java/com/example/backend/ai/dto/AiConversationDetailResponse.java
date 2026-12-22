package com.example.backend.ai.dto;

import java.time.Instant;
import java.util.List;

public record AiConversationDetailResponse(
        Long id,
        String title,
        List<AiChatMessage> messages,
        Instant updatedAt
) {
}
