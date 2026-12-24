package com.example.backend.ai.rag;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.example.backend.ai.AiContextService;
import com.example.backend.ai.AiConversationService;
import com.example.backend.ai.AiEmbeddingException;
import com.example.backend.ai.MiniMaxEmbeddingClient;
import com.example.backend.ai.dto.AiChatMessage;
import com.example.backend.book.Book;

@Service
public class AiRagRetrievalService {

    private static final Logger log = LoggerFactory.getLogger(AiRagRetrievalService.class);
    private static final int TOP_K = 20;
    private static final int MAX_SOURCES = 6;
    private static final int MAX_CHUNKS_PER_CHAPTER = 2;
    private static final int MAX_CONTEXT_CHARS = 9000;

    private final JdbcTemplate jdbcTemplate;
    private final MiniMaxEmbeddingClient embeddingClient;
    private final AiContextService contextService;
    private final AiConversationService conversationService;

    public AiRagRetrievalService(JdbcTemplate jdbcTemplate,
                                 MiniMaxEmbeddingClient embeddingClient,
                                 AiContextService contextService,
                                 AiConversationService conversationService) {
        this.jdbcTemplate = jdbcTemplate;
        this.embeddingClient = embeddingClient;
        this.contextService = contextService;
        this.conversationService = conversationService;
    }

    public AiRagContext retrieve(Long userId,
                                 Long conversationId,
                                 String message,
                                 List<AiChatMessage> history,
                                 Long activeBookId) {
        Book activeBook = contextService.resolveConversationBook(userId, message, activeBookId, history);
        Long bookId = activeBook == null ? null : activeBook.getId();
        String bookTitle = activeBook == null ? null : activeBook.getTitle();
        if (bookId != null && !bookId.equals(activeBookId)) {
            try {
                conversationService.updateActiveBook(conversationId, bookId);
            } catch (RuntimeException ex) {
                log.warn("Failed to persist active book: {}", ex.getMessage());
            }
        }
        if (activeBook == null && message != null && message.contains("《") && message.contains("》")) {
            return new AiRagContext(
                    AiRagContext.NO_RESULTS,
                    null,
                    null,
                    List.of(),
                    "用户提到的书名在站内书库中没有找到。请直接说明站内没有收录这本书，不要编造内容。");
        }
        if (!embeddingClient.isConfigured()) {
            log.warn("AI RAG embedding is not configured; skipping chapter retrieval");
            return AiRagContext.empty(AiRagContext.EMBEDDING_NOT_CONFIGURED, bookId, bookTitle);
        }
        String query = buildQuery(activeBook, history, message);
        float[] queryVector;
        try {
            queryVector = embeddingClient.embedQuery(query);
        } catch (AiEmbeddingException ex) {
            log.warn("AI RAG query embedding failed: {}", ex.getMessage());
            return AiRagContext.empty(AiRagContext.EMBEDDING_FAILED, bookId, bookTitle);
        }
        String vector = toVectorLiteral(queryVector);
        String sql = "SELECT cc.book_id, b.title AS book_title, cc.chapter_id, "
                + "c.chapter_index, c.title AS chapter_title, cc.chunk_index, cc.text, "
                + "1 - (cc.embedding <=> CAST(? AS vector)) AS score "
                + "FROM chapter_chunks cc "
                + "JOIN chapters c ON c.id = cc.chapter_id "
                + "JOIN books b ON b.id = cc.book_id "
                + "WHERE cc.embedding IS NOT NULL "
                + (bookId == null ? "" : "AND cc.book_id = ? ")
                + "ORDER BY cc.embedding <=> CAST(? AS vector) LIMIT ?";
        List<Object> args = new ArrayList<>();
        args.add(vector);
        if (bookId != null) {
            args.add(bookId);
        }
        args.add(vector);
        args.add(TOP_K);
        List<Map<String, Object>> rows;
        try {
            rows = jdbcTemplate.queryForList(sql, args.toArray());
        } catch (DataAccessException ex) {
            log.warn("AI RAG vector query failed: {}", ex.getMessage());
            return AiRagContext.empty(AiRagContext.INDEX_UNAVAILABLE, bookId, bookTitle);
        }
        if (rows.isEmpty()) {
            return AiRagContext.empty(AiRagContext.NO_RESULTS, bookId, bookTitle);
        }
        List<AiRagSource> sources = new ArrayList<>();
        StringBuilder context = new StringBuilder();
        Map<Long, Integer> chapterChunkCounts = new HashMap<>();
        for (Map<String, Object> row : rows) {
            Long chapterId = ((Number) row.get("chapter_id")).longValue();
            int used = chapterChunkCounts.getOrDefault(chapterId, 0);
            if (used >= MAX_CHUNKS_PER_CHAPTER) {
                continue;
            }
            chapterChunkCounts.put(chapterId, used + 1);
            int sourceIndex = sources.size() + 1;
            String chapterTitle = (String) row.get("chapter_title");
            Integer chapterIndex = row.get("chapter_index") == null
                    ? null : ((Number) row.get("chapter_index")).intValue();
            AiRagSource source = new AiRagSource(
                    sourceIndex,
                    ((Number) row.get("book_id")).longValue(),
                    (String) row.get("book_title"),
                    chapterId,
                    chapterIndex,
                    chapterTitle,
                    ((Number) row.get("chunk_index")).intValue(),
                    ((Number) row.get("score")).doubleValue());
            sources.add(source);
            String text = (String) row.get("text");
            context.append("[来源 ").append(sourceIndex).append("]\n")
                    .append("书名：《").append(source.bookTitle()).append("》\n")
                    .append("章节：第 ").append(chapterIndex == null ? "?" : chapterIndex + 1).append(" 章 ")
                    .append(chapterTitle == null ? "" : chapterTitle).append('\n')
                    .append("内容：").append(text == null ? "" : text).append("\n\n");
            if (sources.size() >= MAX_SOURCES || context.length() >= MAX_CONTEXT_CHARS) {
                break;
            }
        }
        if (sources.isEmpty()) {
            return AiRagContext.empty(AiRagContext.NO_RESULTS, bookId, bookTitle);
        }
        return new AiRagContext(
                AiRagContext.OK, bookId, bookTitle, sources, context.toString().trim());
    }

    private String buildQuery(Book activeBook, List<AiChatMessage> history, String message) {
        StringBuilder query = new StringBuilder();
        if (activeBook != null) {
            query.append("《").append(activeBook.getTitle()).append("》 ");
        }
        List<String> userMessages = new ArrayList<>();
        for (AiChatMessage item : history) {
            if ("user".equals(item.role()) && item.content() != null && !item.content().isBlank()) {
                userMessages.add(item.content().trim());
            }
        }
        for (int index = Math.max(0, userMessages.size() - 3); index < userMessages.size(); index++) {
            query.append(userMessages.get(index)).append(' ');
        }
        if (message != null && !message.isBlank()) {
            query.append(message.trim());
        }
        String text = query.toString().trim();
        return text.length() > 2000 ? text.substring(0, 2000) : text;
    }

    private String toVectorLiteral(float[] vector) {
        StringBuilder builder = new StringBuilder("[");
        for (int index = 0; index < vector.length; index++) {
            if (index > 0) {
                builder.append(',');
            }
            builder.append(String.format(Locale.ROOT, "%.6f", vector[index]));
        }
        return builder.append(']').toString();
    }
}
