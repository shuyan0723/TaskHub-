package com.example.backend.ai.rag;

import java.util.ArrayList;
import java.util.List;

/**
 * 章节正文切块：自然段优先，目标 700-1000 字，相邻块保留约 120 字重叠。
 */
public final class AiRagChunker {

    static final int TARGET = 850;
    static final int MIN = 650;
    static final int MAX = 900;
    static final int OVERLAP = 120;

    private AiRagChunker() {
    }

    public static List<String> chunk(String content) {
        if (content == null || content.isBlank()) {
            return List.of();
        }
        String normalized = content.replace("\r\n", "\n").replace('\r', '\n');
        List<String> paragraphs = new ArrayList<>();
        for (String paragraph : normalized.split("\\n+")) {
            String trimmed = paragraph.trim();
            if (!trimmed.isEmpty()) {
                paragraphs.add(trimmed);
            }
        }
        List<String> chunks = new ArrayList<>();
        StringBuilder body = new StringBuilder();
        String overlap = "";
        for (String paragraph : paragraphs) {
            if (paragraph.length() > MAX) {
                if (!body.isEmpty()) {
                    overlap = flush(chunks, body, overlap);
                }
                int start = 0;
                while (start < paragraph.length()) {
                    int end = Math.min(paragraph.length(), start + MAX);
                    String part = paragraph.substring(start, end);
                    if (!part.isBlank()) {
                        chunks.add(part);
                    }
                    if (end == paragraph.length()) {
                        overlap = tail(part);
                        break;
                    }
                    start = end - OVERLAP;
                }
                continue;
            }
            if (!body.isEmpty() && body.length() + paragraph.length() + 1 > MAX) {
                overlap = flush(chunks, body, overlap);
            }
            if (!body.isEmpty()) {
                body.append('\n');
            }
            body.append(paragraph);
            if (body.length() >= TARGET) {
                overlap = flush(chunks, body, overlap);
            }
        }
        if (!body.isEmpty()) {
            String current = body.toString().trim();
            String withOverlap = overlap.isEmpty() ? current : overlap + "\n" + current;
            if (!withOverlap.isBlank()) {
                chunks.add(withOverlap);
            }
        }
        return chunks;
    }

    private static String flush(List<String> chunks, StringBuilder body, String overlap) {
        String current = body.toString().trim();
        body.setLength(0);
        if (current.isEmpty()) {
            return overlap;
        }
        String chunk = overlap.isEmpty() ? current : overlap + "\n" + current;
        if (!chunk.isBlank()) {
            chunks.add(chunk);
        }
        return tail(current);
    }

    private static String tail(String text) {
        return text.length() <= OVERLAP ? text : text.substring(text.length() - OVERLAP);
    }
}
