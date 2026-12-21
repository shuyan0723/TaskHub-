package com.example.backend.book.dto;

public record ChapterSummaryResponse(
        Long id,
        int chapterIndex,
        String title,
        Integer wordCount
) {
}
