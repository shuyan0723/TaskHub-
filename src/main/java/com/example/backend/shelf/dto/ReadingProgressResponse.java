package com.example.backend.shelf.dto;

import java.time.Instant;

public record ReadingProgressResponse(
        Long bookId,
        Long chapterId,
        int chapterIndex,
        String chapterTitle,
        Instant updatedAt
) {
}
