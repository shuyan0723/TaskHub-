package com.example.backend.booktest.dto;

import com.example.backend.book.dto.BookResponse;

public record RecommendedBookResponse(
        BookResponse book,
        String reason
) {
}
