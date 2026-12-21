package com.example.backend.book;

public record ImportSummary(int total, int imported, int skipped, int failed) {
}
