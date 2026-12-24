package com.example.backend.circle.dto;

import java.time.Instant;

public record CirclePostResponse(
        Long id,
        String title,
        String content,
        Long authorId,
        String authorName,
        String authorAvatarUrl,
        Instant createdAt,
        Instant updatedAt,
        long commentCount
) {
}
