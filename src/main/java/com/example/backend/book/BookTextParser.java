package com.example.backend.book;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

/**
 * 把 Project Gutenberg 的纯文本切成可阅读的章节。
 *
 * <p>清洗步骤：去掉 Gutenberg 文件头/尾，识别 CHAPTER/BOOK/PART 等标题行；
 * 大部分书能按章节切，识别不到时按段落切成约 6000 字符的“节”。</p>
 */
@Component
public class BookTextParser {

    private static final Pattern START_MARKER = Pattern.compile(
            "\\*\\*\\*\\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\\*\\*\\*",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );

    private static final Pattern END_MARKER = Pattern.compile(
            "\\*\\*\\*\\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\\*\\*\\*",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );

    private static final Pattern CHAPTER_HEADING = Pattern.compile(
            "(?m)^[ \\t]*(?:CHAPTER|Chapter|BOOK|Book|PART|Part|ACT|Act|SCENE|Scene|SECTION|Section|VOLUME|Volume|STAVE|Stave)"
                    + "[ \\t]+[A-Za-z0-9IVXLCDM]+(?:[.:\\-–—][^\\n]*)?[ \\t]*$"
    );

    /**
     * 中文书常见两种标题：第一回/第一章/第一卷，或者故事集的（一）（二）。
     */
    private static final Pattern CHINESE_CHAPTER_HEADING = Pattern.compile(
            "(?m)^[ \\t\\u3000]*(?:第[一二三四五六七八九十百千万零〇两0-9]+[回章节卷篇部]"
                    + "|[（(][一二三四五六七八九十百千万零〇两0-9]+[）)])[^\\n]*$"
    );

    private static final Pattern WORD = Pattern.compile("[\\p{L}\\p{N}']+");
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");
    private static final int MAX_CHAPTER_CHARS = 6000;
    private static final int MIN_CHAPTER_CHARS = 100;

    public ParsedBook parse(String rawText) {
        String text = clean(rawText);
        if (text.isBlank()) {
            throw new IllegalArgumentException("正文为空");
        }

        Matcher start = START_MARKER.matcher(text);
        if (start.find()) {
            text = text.substring(start.end());
        }
        Matcher end = END_MARKER.matcher(text);
        if (end.find()) {
            text = text.substring(0, end.start());
        }
        text = text.trim();
        if (text.isBlank()) {
            throw new IllegalArgumentException("去除 Gutenberg 文件头/尾后正文为空");
        }

        List<ParsedChapter> chapters = splitByHeadings(text);
        if (chapters.size() < 2) {
            chapters = splitBySize(text);
        }
        if (chapters.isEmpty()) {
            throw new IllegalArgumentException("无法拆分章节");
        }

        return new ParsedBook(text, List.copyOf(chapters), countWords(text));
    }

    public int countWords(String text) {
        if (text == null || text.isBlank()) {
            return 0;
        }
        int count = 0;
        Matcher matcher = WORD.matcher(text);
        while (matcher.find()) {
            count++;
        }
        return count;
    }

    public String excerpt(String text, int maxChars) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String normalized = WHITESPACE.matcher(text).replaceAll(" ").trim();
        if (normalized.length() <= maxChars) {
            return normalized;
        }
        return normalized.substring(0, maxChars).trim() + "…";
    }

    private String clean(String rawText) {
        if (rawText == null) {
            return "";
        }
        return rawText.replace("\uFEFF", "")
                .replace("\u0000", "")
                .replace("\r\n", "\n")
                .replace('\r', '\n');
    }

    private List<ParsedChapter> splitByHeadings(String text) {
        List<Heading> headings = new ArrayList<>();
        for (Pattern pattern : List.of(CHAPTER_HEADING, CHINESE_CHAPTER_HEADING)) {
            Matcher matcher = pattern.matcher(text);
            while (matcher.find()) {
                String title = WHITESPACE.matcher(matcher.group()).replaceAll(" ").trim();
                headings.add(new Heading(matcher.start(), matcher.end(), title));
            }
        }
        headings.sort(Comparator.comparingInt(Heading::start));
        if (headings.size() < 2) {
            return List.of();
        }

        List<ParsedChapter> chapters = new ArrayList<>();
        for (int i = 0; i < headings.size(); i++) {
            Heading heading = headings.get(i);
            int contentStart = heading.end();
            int contentEnd = i + 1 < headings.size() ? headings.get(i + 1).start() : text.length();
            String content = text.substring(contentStart, contentEnd).trim();
            if (content.length() < MIN_CHAPTER_CHARS) {
                continue;
            }
            String title = heading.title().isBlank() ? "第 " + (chapters.size() + 1) + " 节" : heading.title();
            chapters.add(new ParsedChapter(truncateTitle(title), content));
        }
        return chapters;
    }

    private List<ParsedChapter> splitBySize(String text) {
        List<String> pieces = new ArrayList<>();
        String[] paragraphs = text.split("\\n\\s*\\n");
        for (String paragraph : paragraphs) {
            String trimmed = paragraph.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            if (trimmed.length() <= MAX_CHAPTER_CHARS) {
                pieces.add(trimmed);
            } else {
                int start = 0;
                while (start < trimmed.length()) {
                    int end = Math.min(trimmed.length(), start + MAX_CHAPTER_CHARS);
                    if (end < trimmed.length()) {
                        int boundary = trimmed.lastIndexOf('\n', end);
                        if (boundary <= start) {
                            boundary = trimmed.lastIndexOf(' ', end);
                        }
                        if (boundary > start) {
                            end = boundary;
                        }
                    }
                    pieces.add(trimmed.substring(start, end).trim());
                    start = end;
                }
            }
        }

        List<ParsedChapter> chapters = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String piece : pieces) {
            if (current.length() > 0 && current.length() + piece.length() + 2 > MAX_CHAPTER_CHARS) {
                chapters.add(new ParsedChapter("第 " + (chapters.size() + 1) + " 节", current.toString().trim()));
                current.setLength(0);
            }
            if (piece.isEmpty()) {
                continue;
            }
            if (current.length() > 0) {
                current.append("\n\n");
            }
            current.append(piece);
        }
        if (current.length() > 0) {
            chapters.add(new ParsedChapter("第 " + (chapters.size() + 1) + " 节", current.toString().trim()));
        }
        return chapters;
    }

    private String truncateTitle(String title) {
        return title.length() <= 255 ? title : title.substring(0, 255);
    }

    private record Heading(int start, int end, String title) {
    }
}
