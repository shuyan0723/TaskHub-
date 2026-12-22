package com.example.backend.recommendation.dto;

import java.util.List;

public record RecommendationResponse(
        List<RecommendationItemResponse> items,
        int page,
        int size,
        long total,
        boolean hasMore
) {
}
