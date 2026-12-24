package com.example.backend.ai.rag;

import java.util.List;

public record AiRagContext(
        String status,
        Long activeBookId,
        String activeBookTitle,
        List<AiRagSource> sources,
        String contextText
) {

    public static final String OK = "OK";
    public static final String NO_RESULTS = "NO_RESULTS";
    public static final String EMBEDDING_NOT_CONFIGURED = "EMBEDDING_NOT_CONFIGURED";
    public static final String EMBEDDING_FAILED = "EMBEDDING_FAILED";
    public static final String INDEX_UNAVAILABLE = "INDEX_UNAVAILABLE";

    public static AiRagContext empty(String status, Long bookId, String bookTitle) {
        return new AiRagContext(status, bookId, bookTitle, List.of(), "");
    }

    public String promptText() {
        if (!sources.isEmpty()) {
            return contextText;
        }
        if (contextText != null && !contextText.isBlank()) {
            return contextText;
        }
        return switch (status) {
            case EMBEDDING_NOT_CONFIGURED -> "章节检索服务未配置，本次没有检索到章节片段。";
            case EMBEDDING_FAILED -> "章节检索调用失败，本次没有检索到章节片段。";
            case INDEX_UNAVAILABLE -> "章节索引暂时不可用，本次没有检索到章节片段。";
            default -> "本次没有检索到与当前问题相关的章节片段。";
        };
    }
}
