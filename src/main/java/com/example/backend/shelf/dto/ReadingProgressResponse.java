package com.example.backend.shelf.dto;

import java.time.Instant;

public record ReadingProgressResponse(
        Long bookId,
        Long chapterId,
        int chapterIndex,
        int pageIndex,
        String chapterTitle,
        Instant updatedAt
) {
}
