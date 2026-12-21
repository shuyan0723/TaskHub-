package com.example.backend.book.dto;

public record ChapterContentResponse(
        Long chapterId,
        int chapterIndex,
        String title,
        String content
) {
}
