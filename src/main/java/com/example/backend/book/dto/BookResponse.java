package com.example.backend.book.dto;

import java.time.Instant;
import java.util.List;

public record BookResponse(
        Long id,
        String title,
        String description,
        String coverUrl,
        String language,
        Integer wordCount,
        List<String> authors,
        List<String> tags,
        long chapterCount,
        String source,
        String sourceId,
        String sourceUrl,
        String license,
        Instant createdAt
) {
}
