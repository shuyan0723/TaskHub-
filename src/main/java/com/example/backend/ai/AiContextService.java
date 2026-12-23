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
                6. 列举多条内容时使用 1. 2. 3. 编号列表；书名、作者和重点词用 **加粗**；不要使用 - 或 * 作为列表符号。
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

    /**
     * AI 网关不可用时的本地兜底回答。只使用书架、相似书候选和书库现有信息，
     * 不编造书名或情节。
     */
    @Transactional(readOnly = true)
    public String buildFallbackReply(Long userId, String message) {
        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .limit(MAX_SHELF_BOOKS)
                .toList();
        List<RecommendationItemResponse> candidates = recommendationService
                .recommend(userId, 0, MAX_CANDIDATES)
                .items();
        String question = message == null ? "" : message;

        if (isGreeting(question)) {
            if (!shelfItems.isEmpty()) {
                Book first = shelfItems.get(0).getBook();
                return "你好，想读点什么？你书架上的《" + first.getTitle() + "》可以接着读，"
                        + "如果想换一本，也可以去书架页的「为你推荐」里看看。";
            }
            return "你好，想读点什么？可以告诉我你最近想看的类型，"
                    + "也可以先去首页的「中文经典」或「为你推荐」里挑一本。";
        }

        for (ShelfItem item : shelfItems) {
            if (matchesTitle(item.getBook().getTitle(), question)) {
                return fallbackForShelfBook(item.getBook());
            }
        }
        for (RecommendationItemResponse candidate : candidates) {
            if (matchesTitle(candidate.book().title(), question)) {
                return fallbackForCandidate(candidate.book());
            }
        }
        if (!shelfItems.isEmpty()) {
            StringBuilder reply = new StringBuilder("可以按你现在的书架接着读：\n\n");
            for (ShelfItem item : shelfItems.subList(0, Math.min(2, shelfItems.size()))) {
                Book book = item.getBook();
                reply.append("《").append(book.getTitle()).append("》")
                        .append("（").append(authors(book)).append("，").append(statusLabel(item.getStatus())).append("）")
                        .append(descriptionSentence(book.getDescription(), 110))
                        .append('\n');
            }
            reply.append("\n你也可以去书架页的「为你推荐」里换一本。");
            return reply.toString();
        }
        return "可以先从首页的「中文经典」或「为你推荐」里挑一本。"
                + "如果想读短篇，可以直接去「短篇」分类看看。";
    }

    private String fallbackForShelfBook(Book book) {
        return "《" + book.getTitle() + "》是"
                + authors(book) + "的作品。" + descriptionSentence(book.getDescription(), 180)
                + "\n\n想继续了解，可以到书籍详情页看看。";
    }

    private String fallbackForCandidate(BookResponse book) {
        String authorText = book.authors().isEmpty() ? "佚名" : String.join(" / ", book.authors());
        return "《" + book.title() + "》是"
                + authorText + "的作品。" + descriptionSentence(book.description(), 180)
                + "\n\n想继续了解，可以到书籍详情页看看。";
    }

    private boolean isGreeting(String message) {
        return message.trim().toLowerCase().replaceAll("[\\s！!。.~～]+$", "")
                .matches("^(你好|您好|hi|hello|嗨|哈喽|在吗)");
    }

    private boolean matchesTitle(String title, String message) {
        return title != null && title.length() >= 2 && message.contains(title);
    }

    private String descriptionSentence(String description, int maxLength) {
        String text = truncate(description, maxLength);
        return text.isBlank() ? "站内暂时没有这本书的简介。" : "简介：" + text;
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
