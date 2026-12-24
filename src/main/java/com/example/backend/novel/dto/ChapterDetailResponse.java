package com.example.backend.novel.dto;

import java.time.Instant;

import com.example.backend.novel.ChapterStatus;

public record ChapterDetailResponse(
        Long id,
        Long novelId,
        String title,
        String content,
        int chapterIndex,
        ChapterStatus status,
        int wordCount,
        Instant createdAt,
        Instant updatedAt
) {
}
