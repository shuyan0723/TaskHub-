package com.example.backend.shelf.dto;

import java.time.Instant;

import com.example.backend.book.dto.BookResponse;

public record ShelfItemResponse(
        BookResponse book,
        String status,
        Integer chapterIndex,
        String chapterTitle,
        Instant updatedAt
) {
}
