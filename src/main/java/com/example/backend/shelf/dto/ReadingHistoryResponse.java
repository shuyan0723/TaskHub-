package com.example.backend.shelf.dto;

import java.time.Instant;

import com.example.backend.book.dto.BookResponse;

public record ReadingHistoryResponse(
        BookResponse book,
        Long chapterId,
        int chapterIndex,
        int pageIndex,
        String chapterTitle,
        Instant updatedAt
) {
}
