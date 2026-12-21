package com.example.backend.book;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * 本地导入入口。
 *
 * <p>只有显式开启 bookhub.import.enabled=true 时才运行；默认不随正常 Web 启动执行。
 * 例如：{@code java -jar app.jar --spring.main.web-application-type=none --bookhub.import.enabled=true}。</p>
 */
@Component
@ConditionalOnProperty(name = "bookhub.import.enabled", havingValue = "true")
public class BookImportRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BookImportRunner.class);

    private final BookImportService importService;
    private final String sourceDir;
    private final String storageRoot;
    private final boolean exitAfter;

    public BookImportRunner(BookImportService importService,
                            @Value("${bookhub.import.source-dir:.local/import}") String sourceDir,
                            @Value("${bookhub.storage.root:.local/storage}") String storageRoot,
                            @Value("${bookhub.import.exit-after:true}") boolean exitAfter) {
        this.importService = importService;
        this.sourceDir = sourceDir;
        this.storageRoot = storageRoot;
        this.exitAfter = exitAfter;
    }

    @Override
    public void run(ApplicationArguments args) {
        Path importDir = Paths.get(sourceDir).toAbsolutePath().normalize();
        Path storageDir = Paths.get(storageRoot).toAbsolutePath().normalize();
        log.info("Starting BookHub import: sourceDir={} storageRoot={}", importDir, storageDir);
        ImportSummary summary = importService.importCatalog(importDir, storageDir);
        log.info("BookHub import complete: total={} imported={} skipped={} failed={}",
                summary.total(), summary.imported(), summary.skipped(), summary.failed());
        if (exitAfter) {
            System.exit(summary.failed() == 0 ? 0 : 2);
        }
    }
}
