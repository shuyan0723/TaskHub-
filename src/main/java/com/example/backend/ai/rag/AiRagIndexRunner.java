package com.example.backend.ai.rag;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Component;

/**
 * 手动索引入口：只有显式设置 bookhub.ai.rag.index-on-startup=true 才会执行。
 * 不提供未鉴权的 HTTP 索引接口。
 */
@Component
@ConditionalOnProperty(name = "bookhub.ai.rag.index-on-startup", havingValue = "true")
public class AiRagIndexRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AiRagIndexRunner.class);

    private final AiRagIndexService indexService;
    private final ApplicationContext applicationContext;
    private final int bookLimit;
    private final int chapterLimit;
    private final String bookIds;
    private final boolean exitAfter;

    public AiRagIndexRunner(AiRagIndexService indexService,
                            ApplicationContext applicationContext,
                            @Value("${bookhub.ai.rag.index-book-limit:10}") int bookLimit,
                            @Value("${bookhub.ai.rag.index-chapter-limit:1000}") int chapterLimit,
                            @Value("${bookhub.ai.rag.index-book-ids:}") String bookIds,
                            @Value("${bookhub.ai.rag.index-exit:true}") boolean exitAfter) {
        this.indexService = indexService;
        this.applicationContext = applicationContext;
        this.bookLimit = bookLimit;
        this.chapterLimit = chapterLimit;
        this.bookIds = bookIds;
        this.exitAfter = exitAfter;
    }

    @Override
    public void run(ApplicationArguments args) {
        AiRagIndexService.IndexSummary summary = indexService.index(bookLimit, chapterLimit, bookIds);
        log.info("AI RAG index finished: books={}, chapters={}, indexedChapters={}, chunks={}, skipped={}, failed={}",
                summary.books(), summary.chapters(), summary.indexedChapters(),
                summary.chunks(), summary.skippedChapters(), summary.failedChapters());
        if (exitAfter) {
            int code = SpringApplication.exit(applicationContext, () -> 0);
            System.exit(code);
        }
    }
}
