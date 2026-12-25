package com.example.backend.booktest.dto;

import java.util.List;

public record BookTestResultResponse(
        List<String> keywords,
        List<RecommendedBookResponse> books
) {
}
