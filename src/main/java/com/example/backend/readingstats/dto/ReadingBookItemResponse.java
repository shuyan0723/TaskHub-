package com.example.backend.readingstats.dto;

import java.time.Instant;

import com.example.backend.book.dto.BookResponse;

public record ReadingBookItemResponse(
        BookResponse book,
        long readingSeconds,
        long coinsEarned,
        Instant lastReadAt
) {
}
