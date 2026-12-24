package com.example.backend.novel.dto;

import java.time.Instant;

import com.example.backend.novel.NovelStatus;

public record NovelSummaryResponse(
        Long id,
        Long authorId,
        String authorName,
        String title,
        String genre,
        String synopsis,
        String coverColor,
        NovelStatus status,
        long heat,
        long viewCount,
        long likeCount,
        int chapterCount,
        int publishedChapterCount,
        long wordCount,
        boolean likedByMe,
        boolean ownedByMe,
        Instant createdAt,
        Instant updatedAt
) {
}
