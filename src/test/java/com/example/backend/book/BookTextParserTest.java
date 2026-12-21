package com.example.backend.book;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class BookTextParserTest {

    private final BookTextParser parser = new BookTextParser();

    @Test
    void removesGutenbergHeaderFooterAndSplitsChapters() {
        String raw = "The Project Gutenberg eBook of Test\n"
                + "*** START OF THE PROJECT GUTENBERG EBOOK TEST ***\n"
                + "Chapter 1. The Beginning\n"
                + "This is chapter one. ".repeat(12) + "\n"
                + "Chapter 2. The Return\n"
                + "This is chapter two. ".repeat(12) + "\n"
                + "*** END OF THE PROJECT GUTENBERG EBOOK TEST ***\n"
                + "Project Gutenberg License";

        ParsedBook parsed = parser.parse(raw);

        assertThat(parsed.chapters()).hasSize(2);
        assertThat(parsed.chapters().get(0).title()).isEqualTo("Chapter 1. The Beginning");
        assertThat(parsed.chapters().get(1).title()).isEqualTo("Chapter 2. The Return");
        assertThat(parsed.cleanText()).doesNotContain("START OF THE PROJECT GUTENBERG")
                .doesNotContain("Project Gutenberg License");
        assertThat(parsed.wordCount()).isGreaterThan(0);
    }

    @Test
    void fallsBackToSizeSplittingWhenNoChapterHeadingsExist() {
        String raw = ("This is a paragraph with enough text to make a chapter. ".repeat(20) + "\n\n")
                .repeat(20);

        ParsedBook parsed = parser.parse(raw);

        assertThat(parsed.chapters().size()).isGreaterThanOrEqualTo(2);
        assertThat(parsed.chapters().get(0).title()).startsWith("第 ");
        assertThat(parsed.chapters()).allSatisfy(chapter -> {
            assertThat(chapter.content()).isNotBlank();
            assertThat(chapter.content().length()).isLessThanOrEqualTo(6000);
        });
    }

    @Test
    void removesNullBytesFromText() {
        String raw = "Chapter 1. Test\n" + "content\u0000 ".repeat(30)
                + "\nChapter 2. Next\n" + "more content ".repeat(30);

        ParsedBook parsed = parser.parse(raw);

        assertThat(parsed.cleanText()).doesNotContain("\u0000");
        assertThat(parsed.chapters()).allSatisfy(chapter ->
                assertThat(chapter.content()).doesNotContain("\u0000"));
    }
}
