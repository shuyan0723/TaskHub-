package com.example.backend.post.dto;

import java.time.Instant;

import com.example.backend.post.Post;

public record PostResponse(
        Long id,
        String title,
        String content,
        Instant createdAt,
        Instant updatedAt
) {
    public static PostResponse from(Post post) {
        return new PostResponse(
                post.getId(),
                post.getTitle(),
                post.getContent(),
                post.getCreatedAt(),
                post.getUpdatedAt()
        );
    }
}
