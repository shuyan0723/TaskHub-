package com.example.backend.ai.dto;

import java.time.Instant;

public record AiConversationSummaryResponse(
        Long id,
        String title,
        String preview,
        Instant updatedAt,
        long messageCount
) {
}
