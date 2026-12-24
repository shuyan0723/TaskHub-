package com.example.backend.ai.rag;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.ai.AiEmbeddingException;
import com.example.backend.ai.MiniMaxEmbeddingClient;
import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.BookService;
import com.example.backend.book.Chapter;
import com.example.backend.book.ChapterRepository;
import com.example.backend.book.dto.ChapterContentResponse;

@Service
public class AiRagIndexService {

    private static final Logger log = LoggerFactory.getLogger(AiRagIndexService.class);

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private final MiniMaxEmbeddingClient embeddingClient;
    private final BookService bookService;
    private final BookRepository bookRepository;
    private final ChapterRepository chapterRepository;
    private final int batchSize;

    public AiRagIndexService(JdbcTemplate jdbcTemplate,
                             PlatformTransactionManager transactionManager,
                             MiniMaxEmbeddingClient embeddingClient,
                             BookService bookService,
                             BookRepository bookRepository,
                             ChapterRepository chapterRepository,
                             @Value("${bookhub.ai.rag.embedding-batch-size:16}") int batchSize) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.embeddingClient = embeddingClient;
        this.bookService = bookService;
        this.bookRepository = bookRepository;
        this.chapterRepository = chapterRepository;
        this.batchSize = Math.max(1, Math.min(batchSize, 32));
    }

    public IndexSummary index(int bookLimit, int chapterLimit, String bookIds) {
        if (!embeddingClient.isConfigured()) {
            throw new IllegalStateException("MINIMAX_EMBEDDING_API_KEY 未配置，无法执行章节向量化");
        }
        List<Long> selectedIds = parseBookIds(bookIds);
        if (selectedIds.isEmpty()) {
            selectedIds = jdbcTemplate.queryForList(
                    "SELECT DISTINCT book_id FROM chapters ORDER BY book_id", Long.class);
        }
        if (bookLimit > 0 && selectedIds.size() > bookLimit) {
            selectedIds = selectedIds.subList(0, bookLimit);
        }
        int booksProcessed = 0;
        int chaptersProcessed = 0;
        int chaptersIndexed = 0;
        int chunksWritten = 0;
        int skipped = 0;
        int failed = 0;
        for (Long bookId : selectedIds) {
            if (chapterLimit > 0 && chaptersProcessed >= chapterLimit) {
                break;
            }
            Book book = bookRepository.findById(bookId).orElse(null);
            if (book == null) {
                continue;
            }
            List<Chapter> chapters = chapterRepository.findByBookIdOrderByChapterIndexAsc(bookId);
            if (chapters.isEmpty()) {
                continue;
            }
            booksProcessed++;
            for (Chapter chapter : chapters) {
                if (chapterLimit > 0 && chaptersProcessed >= chapterLimit) {
                    break;
                }
                chaptersProcessed++;
                try {
                    ChapterContentResponse content = bookService.getChapterContent(bookId, chapter.getId());
                    List<String> chunks = AiRagChunker.chunk(content.content());
                    if (chunks.isEmpty()) {
                        continue;
                    }
                    List<String> hashes = chunks.stream().map(AiRagIndexService::sha256).toList();
                    if (isIndexed(chapter.getId(), hashes)) {
                        skipped++;
                        continue;
                    }
                    List<float[]> vectors = embedAll(chunks);
                    writeChapter(bookId, chapter.getId(), chunks, hashes, vectors);
                    chaptersIndexed++;
                    chunksWritten += chunks.size();
                } catch (RuntimeException ex) {
                    failed++;
                    log.warn("AI RAG index failed for chapter {}: {}", chapter.getId(), ex.getMessage());
                }
            }
        }
        return new IndexSummary(booksProcessed, chaptersProcessed, chaptersIndexed,
                chunksWritten, skipped, failed);
    }

    private List<float[]> embedAll(List<String> chunks) {
        List<float[]> vectors = new ArrayList<>(chunks.size());
        for (int offset = 0; offset < chunks.size(); offset += batchSize) {
            List<String> batch = chunks.subList(offset, Math.min(chunks.size(), offset + batchSize));
            vectors.addAll(embedWithRetry(batch));
        }
        return vectors;
    }

    private List<float[]> embedWithRetry(List<String> batch) {
        AiEmbeddingException last = null;
        for (int attempt = 0; attempt < 3; attempt++) {
            try {
                return embeddingClient.embed(batch, "db");
            } catch (AiEmbeddingException ex) {
                last = ex;
                if (attempt < 2) {
                    try {
                        Thread.sleep(1000L * (attempt + 1));
                    } catch (InterruptedException interrupted) {
                        Thread.currentThread().interrupt();
                        throw ex;
                    }
                }
            }
        }
        throw last == null ? new AiEmbeddingException("Embedding 调用失败") : last;
    }

    private boolean isIndexed(Long chapterId, List<String> hashes) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT chunk_index, content_hash FROM chapter_chunks WHERE chapter_id = ? ORDER BY chunk_index",
                chapterId);
        if (rows.size() != hashes.size()) {
            return false;
        }
        for (int index = 0; index < rows.size(); index++) {
            Object hash = rows.get(index).get("content_hash");
            if (hash == null || !hashes.get(index).equals(hash.toString())) {
                return false;
            }
        }
        return true;
    }

    private void writeChapter(Long bookId,
                              Long chapterId,
                              List<String> chunks,
                              List<String> hashes,
                              List<float[]> vectors) {
        String sql = "INSERT INTO chapter_chunks "
                + "(chapter_id, chunk_index, text, char_count, book_id, embedding, embedding_model, content_hash, updated_at) "
                + "VALUES (?, ?, ?, ?, ?, CAST(? AS vector), ?, ?, NOW())";
        List<Object[]> batchArgs = new ArrayList<>(chunks.size());
        for (int index = 0; index < chunks.size(); index++) {
            String text = chunks.get(index);
            batchArgs.add(new Object[]{
                    chapterId, index, text, text.length(), bookId,
                    toVectorLiteral(vectors.get(index)), embeddingClient.getModel(), hashes.get(index)
            });
        }
        transactionTemplate.executeWithoutResult(status -> {
            jdbcTemplate.update("DELETE FROM chapter_chunks WHERE chapter_id = ?", chapterId);
            jdbcTemplate.batchUpdate(sql, batchArgs);
        });
    }

    private List<Long> parseBookIds(String bookIds) {
        if (bookIds == null || bookIds.isBlank()) {
            return List.of();
        }
        List<Long> ids = new ArrayList<>();
        Arrays.stream(bookIds.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .forEach(value -> ids.add(Long.parseLong(value)));
        return ids;
    }

    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static String toVectorLiteral(float[] vector) {
        StringBuilder builder = new StringBuilder("[");
        for (int index = 0; index < vector.length; index++) {
            if (index > 0) {
                builder.append(',');
            }
            builder.append(String.format(Locale.ROOT, "%.6f", vector[index]));
        }
        return builder.append(']').toString();
    }

    public record IndexSummary(
            int books,
            int chapters,
            int indexedChapters,
            int chunks,
            int skippedChapters,
            int failedChapters
    ) {
    }
}
