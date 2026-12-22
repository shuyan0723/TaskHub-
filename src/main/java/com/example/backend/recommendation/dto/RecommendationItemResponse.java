package com.example.backend.recommendation.dto;

import com.example.backend.book.dto.BookResponse;

public record RecommendationItemResponse(
        BookResponse book,
        String reason
) {
}
