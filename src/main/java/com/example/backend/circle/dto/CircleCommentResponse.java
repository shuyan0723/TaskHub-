package com.example.backend.circle.dto;

import java.time.Instant;

public record CircleCommentResponse(
        Long id,
        Long postId,
        String content,
        Long authorId,
        String authorName,
        String authorAvatarUrl,
        Instant createdAt
) {
}
