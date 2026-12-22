package com.example.backend.ai;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.ai.dto.AiSuggestionsResponse;
import com.example.backend.book.Author;
import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.Tag;
import com.example.backend.book.dto.BookResponse;
import com.example.backend.recommendation.RecommendationService;
import com.example.backend.recommendation.dto.RecommendationItemResponse;
import com.example.backend.shelf.ShelfItem;
import com.example.backend.shelf.ShelfItemRepository;
import com.example.backend.shelf.ShelfStatus;

/**
 * 给 AI 准备上下文：用户书架、相似书候选和书库规模。
 * 目前是轻量上下文拼接，后续可以在这一层接入真正的 RAG。
 */
@Service
public class AiContextService {

    private static final int MAX_SHELF_BOOKS = 6;
    private static final int MAX_CANDIDATES = 6;

    private final ShelfItemRepository shelfItemRepository;
    private final RecommendationService recommendationService;
    private final BookRepository bookRepository;

    public AiContextService(ShelfItemRepository shelfItemRepository,
                            RecommendationService recommendationService,
                            BookRepository bookRepository) {
        this.shelfItemRepository = shelfItemRepository;
        this.recommendationService = recommendationService;
        this.bookRepository = bookRepository;
    }

    @Transactional(readOnly = true)
    public String buildSystemPrompt(Long userId) {
        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .limit(MAX_SHELF_BOOKS)
                .toList();
        List<RecommendationItemResponse> candidates = recommendationService
                .recommend(userId, 0, MAX_CANDIDATES)
                .items();

        StringBuilder prompt = new StringBuilder();
        prompt.append("你是 BookHub 的阅读助手“小书”。请用简体中文回答，像一位熟悉书、说话自然的朋友。");
        prompt.append("不要使用“作为一名 AI 语言模型”之类的套话，不要为了凑字数反复总结。\n\n");

        prompt.append("用户书架：\n");
        if (shelfItems.isEmpty()) {
            prompt.append("- 暂无，用户还没有把书加入书架。\n");
        } else {
            for (ShelfItem item : shelfItems) {
                Book book = item.getBook();
                prompt.append("- 《").append(book.getTitle()).append("》")
                        .append("（").append(authors(book)).append("，").append(statusLabel(item.getStatus())).append("）");
                String tags = tags(book);
                if (!tags.isEmpty()) {
                    prompt.append(" 标签：").append(tags);
                }
                String description = truncate(book.getDescription(), 240);
                if (!description.isBlank()) {
                    prompt.append(" 简介：").append(description);
                }
                prompt.append('\n');
            }
        }

        prompt.append("\n站内书库候选（可以优先从这里推荐，它们都在 BookHub 书库里）：\n");
        if (candidates.isEmpty()) {
            prompt.append("- 暂无候选。\n");
        } else {
            for (RecommendationItemResponse candidate : candidates) {
                BookResponse book = candidate.book();
                prompt.append("- 《").append(book.title()).append("》")
                        .append("（").append(String.join(" / ", book.authors())).append("）");
                if (!book.tags().isEmpty()) {
                    prompt.append(" 标签：").append(String.join("、", book.tags().stream().limit(4).toList()));
                }
                String description = truncate(book.description(), 140);
                if (!description.isBlank()) {
                    prompt.append(" 简介：").append(description);
                }
                prompt.append('\n');
            }
        }

        prompt.append("\n站内书库共 ").append(bookRepository.count()).append(" 本公版书。\n");
        prompt.append("""
                回答要求：
                1. 推荐书籍时给出书名、作者和一句简短理由，优先推荐上面的书库候选。
                2. 不确定或站内没有收录时，直接说明，不要编造书名、作者、情节或引用。
                3. 用户没有明确要求时不要剧透关键结局。
                4. 通常控制在 150-300 字；需要列书单或计划时可以用短列表。
                5. 不讨论违法、危险、隐私或其他与阅读无关的不良内容。
                """);
        return prompt.toString();
    }

    @Transactional(readOnly = true)
    public AiSuggestionsResponse suggestions(Long userId) {
        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .limit(2)
                .toList();
        if (shelfItems.isEmpty()) {
            return new AiSuggestionsResponse(List.of(
                    "帮我推荐一本适合睡前读的短篇",
                    "想读中国古典小说，应该从哪本开始？",
                    "帮我规划一周的阅读计划"
            ));
        }
        String first = shelfItems.get(0).getBook().getTitle();
        String second = shelfItems.size() > 1 ? shelfItems.get(1).getBook().getTitle() : null;
        return new AiSuggestionsResponse(List.of(
                "《" + first + "》主要讲了什么？",
                second == null
                        ? "帮我推荐一本和《" + first + "》类似的书"
                        : "《" + second + "》值得读吗？",
                "帮我规划一周的阅读计划"
        ));
    }

    private String authors(Book book) {
        return book.getAuthors().stream()
                .map(Author::getName)
                .sorted()
                .findFirst()
                .map(name -> book.getAuthors().size() > 1 ? name + " 等" : name)
                .orElse("佚名");
    }

    private String tags(Book book) {
        return book.getTags().stream()
                .map(Tag::getName)
                .sorted()
                .limit(4)
                .reduce((left, right) -> left + "、" + right)
                .orElse("");
    }

    private String statusLabel(ShelfStatus status) {
        return switch (status) {
            case READING -> "在读";
            case WANT_TO_READ -> "想读";
            case FINISHED -> "已读";
        };
    }

    private String truncate(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String cleaned = value.replaceAll("\\s+", " ").trim();
        return cleaned.length() <= maxLength ? cleaned : cleaned.substring(0, maxLength) + "…";
    }
}
