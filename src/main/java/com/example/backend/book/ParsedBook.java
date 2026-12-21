package com.example.backend.book;

import java.util.List;

public record ParsedBook(String cleanText, List<ParsedChapter> chapters, int wordCount) {
}
