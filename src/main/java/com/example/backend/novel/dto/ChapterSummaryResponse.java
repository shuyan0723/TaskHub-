package com.example.backend.novel.dto;

import java.time.Instant;

import com.example.backend.novel.ChapterStatus;

public record ChapterSummaryResponse(
        Long id,
        String title,
        int chapterIndex,
        ChapterStatus status,
        int wordCount,
        Instant createdAt,
        Instant updatedAt
) {
}
