package com.example.backend.ai.rag;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class AiRagChunkerTest {

    @Test
    void splitsLongContentIntoOverlappingParagraphChunks() {
        StringBuilder content = new StringBuilder();
        for (int index = 0; index < 20; index++) {
            content.append("第").append(index).append("段")
                    .append("天地玄黄宇宙洪荒日月盈昃辰宿列张寒来暑往秋收冬藏闰余成岁律吕调阳云腾致雨露结为霜金生丽水玉出昆冈".repeat(2))
                    .append("\n\n");
        }

        List<String> chunks = AiRagChunker.chunk(content.toString());

        assertTrue(chunks.size() >= 2);
        for (String chunk : chunks) {
            assertFalse(chunk.isBlank());
            assertTrue(chunk.length() <= AiRagChunker.MAX + AiRagChunker.OVERLAP + 2,
                    "chunk too long: " + chunk.length());
        }
        for (int index = 0; index + 1 < chunks.size(); index++) {
            String previous = chunks.get(index);
            String next = chunks.get(index + 1);
            String tail = previous.substring(Math.max(0, previous.length() - AiRagChunker.OVERLAP));
            assertTrue(next.startsWith(tail), "adjacent chunks should keep overlap");
        }
        assertEquals(1, AiRagChunker.chunk("仅一段正文").size());
        assertEquals(0, AiRagChunker.chunk("   ").size());
    }
}
