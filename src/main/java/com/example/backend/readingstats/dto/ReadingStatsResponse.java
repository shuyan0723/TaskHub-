package com.example.backend.readingstats.dto;

import java.util.List;

public record ReadingStatsResponse(
        long totalReadingSeconds,
        long totalCoinsEarned,
        long todayReadingSeconds,
        int bookCount,
        List<ReadingBookItemResponse> books
) {
}
