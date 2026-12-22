package com.example.backend.ai.dto;

import java.util.List;

public record AiConversationListResponse(List<AiConversationSummaryResponse> conversations) {
}
