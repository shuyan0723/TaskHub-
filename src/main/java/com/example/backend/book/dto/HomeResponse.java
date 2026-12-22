package com.example.backend.book.dto;

import java.util.List;

import com.example.backend.common.PageResponse;

public record HomeResponse(
        List<BookResponse> continueReading,
        PageResponse<BookResponse> recommendations
) {
}
