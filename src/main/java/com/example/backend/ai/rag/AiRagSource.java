package com.example.backend.ai.rag;

public record AiRagSource(
        int sourceIndex,
        Long bookId,
        String bookTitle,
        Long chapterId,
        Integer chapterIndex,
        String chapterTitle,
        Integer chunkIndex,
        double score
) {
}
