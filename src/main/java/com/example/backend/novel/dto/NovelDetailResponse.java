package com.example.backend.novel.dto;

import java.util.List;

public record NovelDetailResponse(
        NovelSummaryResponse novel,
        List<ChapterSummaryResponse> chapters
) {
}
