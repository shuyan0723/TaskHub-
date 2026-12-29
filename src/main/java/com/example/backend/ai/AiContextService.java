package com.example.backend.ai;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.ai.dto.AiChatMessage;
import com.example.backend.ai.dto.AiBookReference;
import com.example.backend.ai.dto.AiSuggestionsResponse;
import com.example.backend.book.Author;
import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.Chapter;
import com.example.backend.book.ChapterRepository;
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
    private static final int MAX_FALLBACK_CANDIDATES = 20;
    private static final int MAX_FALLBACK_RESULTS = 3;
    private static final String NO_MATCH = "__none__";
    private static final Pattern TITLE_PATTERN = Pattern.compile("《([^《》]{1,60})》");
    private static final Pattern MORE_INTENT = Pattern.compile(
            "还有别的|还有吗|还有没有|换一批|换几本|换一本|再来|再推荐|其他推荐|其它推荐|别的推荐|别的书|还有什么");
    private static final Pattern RECOMMEND_INTENT = Pattern.compile(
            "推荐|读什么|看什么|有什么书|找书|书单|想读|适合.*读");
    private static final Pattern PLAN_INTENT = Pattern.compile(
            "阅读计划|读书计划|一周.*读|每天.*读|一周.*看完");
    private static final Pattern CONTEXT_CHECK = Pattern.compile(
            "上下文|没有记忆|记得.*吗|刚才.*(说|聊|讲)|之前.*(说|聊|讲)|上面.*(说|聊|讲)|我说.*什么|聊到哪|我们聊");
    private static final Pattern DETAIL_INTENT = Pattern.compile(
            "详细|展开|深入|继续|接着|再讲|多讲|然后呢|后来呢|往下|讲下去|说下去|讲讲|介绍一下|说一下|"
                    + "主要内容|讲了什么|讲了啥|讲什么|值得读|值得看|怎么样|好看吗|书评|评价|分析|解读|"
                    + "主题|人物|情节|作者是谁|背景");
    private static final Pattern DETAILED_REQUEST = Pattern.compile(
            "详细|展开|深入|具体|章节|目录|多讲|继续讲|再讲");
    private static final Pattern TITLE_TRAILING = Pattern.compile(
            "(主要)?(讲了哪些内容|讲了哪些|讲了些什么|讲了什么|讲了啥|讲的是什么故事|讲的是什么|讲什么故事|"
                    + "讲什么|讲述了什么|讲述了啥|讲述什么|说了什么|说了啥|说的是什么|说了些什么|"
                    + "内容是什么|是什么内容|主要内容|内容简介|内容|简介|"
                    + "值得读吗|值得一看吗|值得读|值得看|好看吗|好看么|怎么样|如何|"
                    + "书评|评价|分析|解读|大意|主题|人物|情节|背景|这本书|这本|这书)$");
    private static final Pattern TITLE_PREFIX = Pattern.compile(
            "^(请问|请|帮我|帮忙|麻烦|我想|我要|想让你|想请你|想|你能不能|你可不可以|可以|能不能|给我|"
                    + "你|关于|先|再|详细|具体|仔细|认真|我喜欢|喜欢)+");
    private static final Pattern TITLE_ACTION = Pattern.compile(
            "^(讲|说|介绍|聊聊|谈谈|说说|分析|解读|说明|评价|评析|推荐|看看|看|了解)(一下|下|一讲|讲|看|说|吧)?");
    private static final Pattern TITLE_PARTICLE = Pattern.compile("^(一下|下|一讲|讲|看)+");
    private static final Pattern TITLE_PUNCTUATION = Pattern.compile(
            "[\\s，。！？、；：,.!?;:…~～\"'“”‘’（）()《》【】\\[\\]\\-—]+");
    private static final Pattern TITLE_PARTICLE_SUFFIX = Pattern.compile("(吗|呢|吧|啊|呀|的)+$");
    private static final Set<String> TITLE_STOP_WORDS = Set.of(
            "这本书", "这本", "它", "这个", "那个", "内容", "情节", "人物", "简介", "作者",
            "书", "故事", "详细讲下", "讲下", "下", "一下");
    private static final Map<String, List<String>> GENRE_TAGS = createGenreTags();
    private static final Map<String, String> TAG_LABELS = createTagLabels();

    private final ShelfItemRepository shelfItemRepository;
    private final RecommendationService recommendationService;
    private final BookRepository bookRepository;
    private final ChapterRepository chapterRepository;

    public AiContextService(ShelfItemRepository shelfItemRepository,
                            RecommendationService recommendationService,
                            BookRepository bookRepository,
                            ChapterRepository chapterRepository) {
        this.shelfItemRepository = shelfItemRepository;
        this.recommendationService = recommendationService;
        this.bookRepository = bookRepository;
        this.chapterRepository = chapterRepository;
    }

    @Transactional(readOnly = true)
    public String buildSystemPrompt(Long userId) {
        return buildSystemPrompt(userId, List.of());
    }

    @Transactional(readOnly = true)
    public String buildSystemPrompt(Long userId, List<AiChatMessage> history) {
        return buildSystemPrompt(userId, history, null);
    }

    @Transactional(readOnly = true)
    public String buildSystemPrompt(Long userId, List<AiChatMessage> history, String retrievalContext) {
        List<AiChatMessage> safeHistory = history == null ? List.of() : history;
        String currentQuestion = lastUserMessage(safeHistory);
        List<AiChatMessage> priorMessages = priorMessages(safeHistory);
        Set<String> seenTitles = mentionedTitles(priorMessages);

        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .limit(MAX_SHELF_BOOKS)
                .toList();
        List<RecommendationItemResponse> candidates = recommendationService
                .recommend(userId, 0, MAX_FALLBACK_CANDIDATES)
                .items()
                .stream()
                .filter(candidate -> !seenTitles.contains(candidate.book().title()))
                .limit(MAX_CANDIDATES)
                .toList();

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
                String tags = translatedTags(book);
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

        prompt.append("\n站内书库参考候选（由用户书架相似度算出，已过滤掉本次对话前面出现过的书，"
                + "只是可选的参考池，不是每轮都必须推荐的内容）：\n");
        if (candidates.isEmpty()) {
            prompt.append("- 暂无候选。\n");
        } else {
            for (RecommendationItemResponse candidate : candidates) {
                BookResponse book = candidate.book();
                prompt.append("- 《").append(book.title()).append("》")
                        .append("（").append(String.join(" / ", book.authors())).append("）");
                String tagText = translatedTags(book);
                if (!tagText.isEmpty()) {
                    prompt.append(" 标签：").append(tagText);
                }
                String description = truncate(book.description(), 140);
                if (!description.isBlank()) {
                    prompt.append(" 简介：").append(description);
                }
                prompt.append('\n');
            }
        }

        String genre = detectGenre(currentQuestion);
        if (genre == null && MORE_INTENT.matcher(currentQuestion).find()) {
            genre = recentGenre(priorMessages);
        }
        if (genre != null) {
            List<Book> matches = searchGenreBooks(genre, shelfItems, seenTitles, 5);
            prompt.append("\n按用户当前问题在站内书库检索「").append(genre).append("」的结果：\n");
            if (matches.isEmpty()) {
                prompt.append("- 没有检索到匹配的书。请直接告诉用户站内书库暂时没有这类书，"
                        + "不要编造书名或说有收录。\n");
            } else {
                for (Book book : matches) {
                    prompt.append("- 《").append(book.getTitle()).append("》（").append(authors(book)).append("）");
                    String tags = translatedTags(book);
                    if (!tags.isEmpty()) {
                        prompt.append(" 标签：").append(tags);
                    }
                    String description = truncate(book.getDescription(), 100);
                    if (!description.isBlank()) {
                        prompt.append(" 简介：").append(description);
                    }
                    prompt.append('\n');
                }
            }
        }
        if (!seenTitles.isEmpty()) {
            prompt.append("\n本次对话前面已经出现过的书（用户说“还有别的吗”时不要重复推荐）：");
            seenTitles.stream()
                    .sorted()
                    .limit(12)
                    .forEach(title -> prompt.append("《").append(title).append("》"));
            prompt.append('\n');
        }

        prompt.append("\n章节检索结果（只能作为回答依据）：\n");
        if (retrievalContext == null || retrievalContext.isBlank()) {
            prompt.append("- 本次没有检索到章节片段。若用户问人物、剧情或结局，"
                    + "请明确说明站内章节里没有找到依据，不要编造。\n");
        } else {
            prompt.append(retrievalContext).append('\n');
        }

        prompt.append("\n站内书库共 ").append(bookRepository.count()).append(" 本公版书。\n");
        prompt.append("""
                回答要求：
                1. 先直接回答用户当前的问题。只有用户在找书、要推荐或让你规划阅读时才推荐书；不要每轮都复述书架，也不要重复上一轮已经推荐过的书。
                2. 用户说“还有别的吗”“换一批”时，换没在本次对话里出现过的书；用户指定了题材、作者或用途时，优先从上面的“按用户当前问题检索”结果里选。没有检索结果时，如实说明站内暂时没有这类书，不要编造书名。
                3. 只能依据书籍元数据、上面的章节检索片段和最近对话回答；不要编造情节、人物和结局。每条重要判断附上章节出处，例如【《书名》第 X 章】。
                4. 没有检索到能支持说法的片段时，明确说“目前站内章节里没有找到能支持这个说法的内容。”不要编造。
                5. 用户明确问结局或人物走向时，如果检索片段有依据，可以说明相关剧情，不要机械回避。
                6. 推荐书籍时给出书名、作者和一句简短理由；不确定或站内没有收录时，直接说明。
                7. 通常控制在 150-400 字；需要列书单或计划时可以用短列表。
                8. 不讨论违法、危险、隐私或其他与阅读无关的不良内容。
                9. 列举多条内容时使用 1. 2. 3. 编号列表；书名、人物和重点词用 **加粗**；不要使用 - 或 * 作为列表符号。
                10. 回答中所有分类、题材、推荐理由都用中文表达，不要输出英文标签名称；书名和作者按书籍原信息保留。
                11. 不能因为检索不到就返回通用的“你可以告诉我书名或题材”兜底，除非确实没有当前书籍和检索结果。
                12. 如果提供了工具，需要保存/查看笔记等操作时请调用工具，不要编造操作结果；工具执行后用中文简洁说明结果。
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
     * 把对话中已经解析出的书转成前端可直接跳转阅读器的精简书目。
     */
    @Transactional(readOnly = true)
    public AiBookReference bookReference(Long bookId) {
        if (bookId == null) {
            return null;
        }
        return bookRepository.findById(bookId)
                .map(this::toBookReference)
                .orElse(null);
    }

    private AiBookReference toBookReference(Book book) {
        return new AiBookReference(
                book.getId(),
                book.getTitle(),
                authors(book),
                book.getCoverUrl()
        );
    }

    /**
     * 解析当前对话正在讨论的书：本轮明确提到的书 > 会话 active_book_id > 历史里最近讨论的书。
     */
    @Transactional(readOnly = true)
    public Book resolveConversationBook(Long userId,
                                        String message,
                                        Long activeBookId,
                                        List<AiChatMessage> history) {
        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .limit(MAX_SHELF_BOOKS)
                .toList();
        List<RecommendationItemResponse> candidates = recommendationService
                .recommend(userId, 0, MAX_FALLBACK_CANDIDATES)
                .items();
        String question = message == null ? "" : message.trim();
        Book explicit = resolveExplicitBook(question, shelfItems, candidates);
        if (explicit != null) {
            return explicit;
        }
        if (TITLE_PATTERN.matcher(question).find()) {
            return null;
        }
        if (activeBookId != null) {
            Book active = bookRepository.findById(activeBookId).orElse(null);
            if (active != null) {
                return active;
            }
        }
        List<AiChatMessage> safeHistory = history == null ? List.of() : history;
        return lastDiscussedBook(priorMessages(safeHistory), shelfItems, candidates);
    }

    /**
     * AI 网关不可用时的本地兜底回答。只使用书架、相似书候选和书库现有信息，
     * 不编造书名或情节；会根据用户当前问题区分寒暄、问书、推荐、换一批、
     * 指定题材和阅读计划，避免每轮都复读同一批书架书籍。
     */
    @Transactional(readOnly = true)
    public String buildFallbackReply(Long userId, String message) {
        return buildFallbackReply(userId, message, List.of());
    }

    @Transactional(readOnly = true)
    public String buildFallbackReply(Long userId, String message, List<AiChatMessage> history) {
        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .limit(MAX_SHELF_BOOKS)
                .toList();
        List<RecommendationItemResponse> candidates = recommendationService
                .recommend(userId, 0, MAX_FALLBACK_CANDIDATES)
                .items();
        String question = message == null ? "" : message.trim();
        List<AiChatMessage> safeHistory = history == null ? List.of() : history;
        List<AiChatMessage> priorHistory = priorMessages(safeHistory);
        Set<String> seenTitles = mentionedTitles(safeHistory);

        if (isGreeting(question)) {
            if (!shelfItems.isEmpty()) {
                Book first = shelfItems.get(0).getBook();
                return "你好，想读点什么？你书架上的《" + first.getTitle() + "》可以接着读，"
                        + "如果想换一本，也可以去书架页的「为你推荐」里看看。";
            }
            return "你好，想读点什么？可以告诉我你最近想看的类型，"
                    + "也可以先去首页的「中文经典」或「为你推荐」里挑一本。";
        }

        boolean wantsMore = MORE_INTENT.matcher(question).find();
        boolean wantsPlan = PLAN_INTENT.matcher(question).find();
        boolean wantsRecommendation = RECOMMEND_INTENT.matcher(question).find();

        // 问某本书本身时先介绍它；但“推荐一本和《X》类似的书”“还有别的吗”是在找新书，
        // 不能被书名匹配截走，否则又会复读同一本书。
        if (!wantsMore && !wantsPlan && !wantsRecommendation) {
            Book mentionedBook = resolveExplicitBook(question, shelfItems, candidates);
            if (mentionedBook != null) {
                boolean wantsDetail = DETAILED_REQUEST.matcher(question).find();
                boolean alreadyDetailed = wantsDetail && isAlreadyDetailed(priorHistory, mentionedBook);
                return detailReply(mentionedBook, wantsDetail, alreadyDetailed);
            }
        }

        if (wantsMore) {
            return moreReply(userId, shelfItems, candidates, safeHistory);
        }
        if (wantsPlan) {
            return planReply(shelfItems, candidates, seenTitles);
        }
        String genre = detectGenre(question);
        if (genre != null) {
            return genreReply(userId, genre, shelfItems, seenTitles);
        }
        if (wantsRecommendation) {
            return recommendReply(candidates, seenTitles);
        }
        if (CONTEXT_CHECK.matcher(question).find()) {
            return contextReply(lastDiscussedBook(priorHistory, shelfItems, candidates));
        }
        if (DETAIL_INTENT.matcher(question).find()) {
            Book lastBook = lastDiscussedBook(priorHistory, shelfItems, candidates);
            if (lastBook != null) {
                return detailReply(lastBook, true, isAlreadyDetailed(priorHistory, lastBook));
            }
            return "我这边还没有能接着讲的书名，你直接告诉我书名就行，比如「详细讲下某本书」。";
        }
        Matcher titleMatcher = TITLE_PATTERN.matcher(question);
        if (titleMatcher.find()) {
            return "站内书库暂时没有找到《" + titleMatcher.group(1).trim()
                    + "》，可能尚未收录。可以换一本书问我，或者直接告诉我题材，我帮你找几本。";
        }
        return "我暂时没有找到和这个问题直接相关的书。你可以告诉我书名，或者说说想读的题材"
                + "（比如科幻、悬疑、历史、诗歌），我帮你从站内书库找几本。";
    }

    private Book resolveExplicitBook(String question,
                                     List<ShelfItem> shelfItems,
                                     List<RecommendationItemResponse> candidates) {
        Matcher titleMatcher = TITLE_PATTERN.matcher(question);
        while (titleMatcher.find()) {
            Book book = findBookByTitle(titleMatcher.group(1).trim(), shelfItems, candidates);
            if (book != null) {
                return book;
            }
        }
        for (String keyword : titleKeywords(question)) {
            Book book = searchLibraryForTitle(keyword, question);
            if (book != null) {
                return book;
            }
        }
        String knownTitle = longestKnownTitle(question, shelfItems, candidates);
        return knownTitle == null ? null : findBookByTitle(knownTitle, shelfItems, candidates);
    }

    private List<String> titleKeywords(String question) {
        String cleaned = cleanQuestionForTitle(question);
        List<String> keywords = new ArrayList<>();
        addTitleKeyword(keywords, cleaned);
        addTitleKeyword(keywords, stripTitlePrefix(cleaned));
        return keywords;
    }

    private void addTitleKeyword(List<String> keywords, String keyword) {
        if (keyword == null) {
            return;
        }
        String value = keyword.trim();
        if (value.length() >= 2 && !TITLE_STOP_WORDS.contains(value) && !keywords.contains(value)) {
            keywords.add(value);
        }
    }

    private String cleanQuestionForTitle(String question) {
        String cleaned = TITLE_PUNCTUATION.matcher(question).replaceAll("");
        String previous;
        do {
            previous = cleaned;
            Matcher matcher = TITLE_TRAILING.matcher(cleaned);
            if (matcher.find()) {
                cleaned = cleaned.substring(0, matcher.start());
            }
            cleaned = TITLE_PARTICLE_SUFFIX.matcher(cleaned).replaceFirst("");
        } while (!cleaned.equals(previous));
        return cleaned;
    }

    private String stripTitlePrefix(String cleaned) {
        String value = cleaned;
        String previous;
        do {
            previous = value;
            value = TITLE_PREFIX.matcher(value).replaceFirst("");
            value = TITLE_ACTION.matcher(value).replaceFirst("");
            value = TITLE_PARTICLE.matcher(value).replaceFirst("");
        } while (!value.equals(previous));
        return value;
    }

    private Book findBookByTitle(String title,
                                 List<ShelfItem> shelfItems,
                                 List<RecommendationItemResponse> candidates) {
        if (title == null || title.isBlank()) {
            return null;
        }
        String needle = title.trim();
        for (ShelfItem item : shelfItems) {
            if (needle.equalsIgnoreCase(item.getBook().getTitle())) {
                return item.getBook();
            }
        }
        for (RecommendationItemResponse candidate : candidates) {
            if (needle.equalsIgnoreCase(candidate.book().title())) {
                return bookRepository.findById(candidate.book().id()).orElse(null);
            }
        }
        return searchLibraryForTitle(needle, needle);
    }

    private Book searchLibraryForTitle(String keyword, String question) {
        if (keyword == null || keyword.isBlank() || keyword.trim().length() < 2) {
            return null;
        }
        String needle = keyword.trim();
        List<Book> books = bookRepository.findHomeFeed("", "", needle, PageRequest.of(0, 20))
                .getContent();
        return books.stream()
                .filter(book -> book.getTitle() != null && book.getTitle().equalsIgnoreCase(needle))
                .findFirst()
                .or(() -> books.stream()
                        .filter(book -> book.getTitle() != null
                                && book.getTitle().length() >= 2
                                && question.contains(book.getTitle()))
                        .max(Comparator.comparingInt(book -> book.getTitle().length())))
                .or(() -> books.stream()
                        .filter(book -> book.getTitle() != null && book.getTitle().contains(needle))
                        .min(Comparator.comparingInt(book -> book.getTitle().length())))
                .orElse(null);
    }

    private String longestKnownTitle(String question,
                                     List<ShelfItem> shelfItems,
                                     List<RecommendationItemResponse> candidates) {
        List<String> titles = new ArrayList<>();
        for (ShelfItem item : shelfItems) {
            titles.add(item.getBook().getTitle());
        }
        for (RecommendationItemResponse candidate : candidates) {
            titles.add(candidate.book().title());
        }
        return titles.stream()
                .filter(title -> title != null && title.length() >= 2 && question.contains(title))
                .max(Comparator.comparingInt(String::length))
                .orElse(null);
    }

    private String detailReply(Book book, boolean detailed, boolean alreadyDetailed) {
        if (alreadyDetailed) {
            return "关于《" + book.getTitle() + "》，我刚才已经介绍过简介和章节目录了。"
                    + "站内能提供的资料主要就是这些，更细的情节需要到书籍详情页或阅读器里看。"
                    + "如果你想了解某一章，可以告诉我章节名。";
        }
        StringBuilder reply = new StringBuilder("《").append(book.getTitle()).append("》是")
                .append(authors(book)).append("的作品。");
        String tags = translatedTags(book);
        if (!tags.isEmpty()) {
            reply.append("标签：").append(tags).append("。");
        }
        reply.append("\n\n").append(descriptionSentence(book.getDescription(), detailed ? 600 : 180));
        if (detailed) {
            List<Chapter> chapters = chapterRepository.findByBookIdOrderByChapterIndexAsc(book.getId());
            if (chapters.isEmpty()) {
                reply.append("\n\n站内暂时没有收录分章内容。");
            } else {
                reply.append("\n\n全书共 ").append(chapters.size()).append(" 章，章节包括：\n");
                int shown = Math.min(chapters.size(), 8);
                for (int index = 0; index < shown; index++) {
                    Chapter chapter = chapters.get(index);
                    String chapterTitle = chapter.getTitle();
                    if (chapterTitle == null || chapterTitle.isBlank()) {
                        chapterTitle = "第 " + chapter.getChapterIndex() + " 章";
                    }
                    reply.append(index + 1).append(". ").append(chapterTitle).append('\n');
                }
                if (chapters.size() > shown) {
                    reply.append("……\n");
                }
            }
        }
        reply.append("\n\n想继续了解，可以到书籍详情页看看。");
        return reply.toString();
    }

    private Book lastDiscussedBook(List<AiChatMessage> history,
                                   List<ShelfItem> shelfItems,
                                   List<RecommendationItemResponse> candidates) {
        Book lastUserBook = null;
        int lastUserIndex = -1;
        for (int index = history.size() - 1; index >= 0; index--) {
            AiChatMessage message = history.get(index);
            if (!"user".equals(message.role()) || message.content() == null) {
                continue;
            }
            Book book = resolveExplicitBook(message.content(), shelfItems, candidates);
            if (book != null) {
                lastUserBook = book;
                lastUserIndex = index;
                break;
            }
        }
        Book lastAssistantBook = null;
        int lastAssistantIndex = -1;
        for (int index = history.size() - 1; index >= 0; index--) {
            AiChatMessage message = history.get(index);
            if (!"assistant".equals(message.role()) || message.content() == null) {
                continue;
            }
            String title = lastTitleIn(message.content());
            if (title == null) {
                continue;
            }
            Book book = findBookByTitle(title, shelfItems, candidates);
            if (book != null) {
                lastAssistantBook = book;
                lastAssistantIndex = index;
                break;
            }
        }
        if (lastAssistantBook != null && lastAssistantIndex > lastUserIndex) {
            if (lastUserBook != null
                    && lastAssistantBook.getTitle().length() < lastUserBook.getTitle().length()
                    && lastUserBook.getTitle().contains(lastAssistantBook.getTitle())) {
                return lastUserBook;
            }
            return lastAssistantBook;
        }
        return lastUserBook != null ? lastUserBook : lastAssistantBook;
    }

    private boolean isAlreadyDetailed(List<AiChatMessage> history, Book book) {
        String lastAssistant = lastAssistantMessage(history);
        if (lastAssistant == null || !lastAssistant.contains("《" + book.getTitle() + "》")) {
            return false;
        }
        return lastAssistant.contains("全书共 ")
                || lastAssistant.contains("站内暂时没有收录分章内容")
                || lastAssistant.contains("站内能提供的资料主要就是这些");
    }

    private String lastAssistantMessage(List<AiChatMessage> history) {
        for (int index = history.size() - 1; index >= 0; index--) {
            AiChatMessage message = history.get(index);
            if ("assistant".equals(message.role()) && message.content() != null) {
                return message.content();
            }
        }
        return null;
    }

    private String lastTitleIn(String content) {
        Matcher matcher = TITLE_PATTERN.matcher(content);
        String title = null;
        while (matcher.find()) {
            title = matcher.group(1).trim();
        }
        return title;
    }

    private String contextReply(Book lastBook) {
        if (lastBook == null) {
            return "当前这段对话里还没有聊到具体的书。你直接告诉我书名，我就能接着上下文回答。";
        }
        return "记得，刚才我们在聊《" + lastBook.getTitle() + "》。你想继续了解它的哪方面？"
                + "比如主要讲了什么、章节安排，或者值不值得读。";
    }

    private String moreReply(Long userId,
                             List<ShelfItem> shelfItems,
                             List<RecommendationItemResponse> candidates,
                             List<AiChatMessage> history) {
        Set<String> seenTitles = mentionedTitles(history);
        String genre = recentGenre(history);
        if (genre != null) {
            return genreReply(userId, genre, shelfItems, seenTitles);
        }
        List<RecommendationItemResponse> fresh = candidates.stream()
                .filter(candidate -> !seenTitles.contains(candidate.book().title()))
                .limit(MAX_FALLBACK_RESULTS)
                .toList();
        if (!fresh.isEmpty()) {
            StringBuilder reply = new StringBuilder("换几本你书架上还没有的：\n\n");
            for (int index = 0; index < fresh.size(); index++) {
                BookResponse book = fresh.get(index).book();
                reply.append(index + 1).append(". **《").append(book.title()).append("》**")
                        .append("（").append(candidateAuthors(book)).append("）— ")
                        .append(chineseReason(fresh.get(index))).append('\n');
            }
            reply.append("\n如果这些不合口味，可以直接告诉我题材，比如「科幻」「悬疑」「诗歌」。");
            return reply.toString();
        }
        return "相似推荐暂时就这些了，可以到首页或书架页的「为你推荐」里换一批。";
    }

    private String recommendReply(List<RecommendationItemResponse> candidates, Set<String> seenTitles) {
        List<RecommendationItemResponse> fresh = candidates.stream()
                .filter(candidate -> !seenTitles.contains(candidate.book().title()))
                .limit(MAX_FALLBACK_RESULTS)
                .toList();
        if (fresh.isEmpty()) {
            return "相似推荐暂时就这些了，可以到首页的「为你推荐」或书架页的「为你推荐」里换一批。";
        }
        StringBuilder reply = new StringBuilder("适合接着读的几本：\n\n");
        for (int index = 0; index < fresh.size(); index++) {
            BookResponse book = fresh.get(index).book();
            reply.append(index + 1).append(". **《").append(book.title()).append("》**")
                    .append("（").append(candidateAuthors(book)).append("）— ")
                    .append(chineseReason(fresh.get(index))).append('\n');
        }
        reply.append("\n想换更多，可以去首页的「为你推荐」看看。");
        return reply.toString();
    }

    private String genreReply(Long userId,
                              String genre,
                              List<ShelfItem> shelfItems,
                              Set<String> seenTitles) {
        List<Book> books = searchGenreBooks(genre, shelfItems, seenTitles, MAX_FALLBACK_RESULTS);
        if (books.isEmpty()) {
            return "站内书库以公版书为主，暂时没有找到「" + genre + "」相关的书。"
                    + "可以换个题材试试，比如科幻、悬疑、诗歌或历史。";
        }
        StringBuilder reply = new StringBuilder("站内书库里可以看看这几本「").append(genre).append("」：\n\n");
        for (int index = 0; index < books.size(); index++) {
            Book book = books.get(index);
            reply.append(index + 1).append(". **《").append(book.getTitle()).append("》**")
                    .append("（").append(authors(book)).append("）")
                    .append(reasonFor(book)).append('\n');
        }
        reply.append("\n想看别的题材，也可以直接告诉我。");
        return reply.toString();
    }

    private List<Book> searchGenreBooks(String genre,
                                        List<ShelfItem> shelfItems,
                                        Set<String> seenTitles,
                                        int limit) {
        List<Long> excludedIds = new ArrayList<>();
        excludedIds.add(-1L);
        for (ShelfItem item : shelfItems) {
            excludedIds.add(item.getBook().getId());
        }
        List<String> tags = GENRE_TAGS.getOrDefault(genre, List.of());
        List<String> normalizedTags = tags.isEmpty() ? List.of(NO_MATCH) : tags;
        String keyword = genre == null ? "" : genre.trim().toLowerCase();
        Specification<Book> specification = (root, query, cb) -> {
            Subquery<Long> tagMatch = query.subquery(Long.class);
            Root<Book> tagBook = tagMatch.from(Book.class);
            Join<Book, Tag> tagJoin = tagBook.join("tags");
            tagMatch.select(tagBook.get("id")).where(
                    cb.equal(tagBook.get("id"), root.get("id")),
                    cb.lower(tagJoin.get("name")).in(normalizedTags));

            Predicate keywordMatch;
            if (keyword.isEmpty()) {
                keywordMatch = cb.disjunction();
            } else {
                Subquery<Long> authorMatch = query.subquery(Long.class);
                Root<Book> authorBook = authorMatch.from(Book.class);
                Join<Book, Author> authorJoin = authorBook.join("authors");
                authorMatch.select(authorBook.get("id")).where(
                        cb.equal(authorBook.get("id"), root.get("id")),
                        cb.like(cb.lower(authorJoin.get("name")), "%" + keyword + "%"));
                String pattern = "%" + keyword + "%";
                keywordMatch = cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.exists(authorMatch));
            }

            if (query != null && query.getResultType() != Long.class && query.getResultType() != long.class) {
                query.orderBy(
                        cb.asc(cb.selectCase()
                                .when(cb.like(cb.lower(root.get("language")), "zh%"), 0)
                                .otherwise(1)),
                        cb.desc(root.get("id")));
            }
            return cb.and(
                    cb.not(root.get("id").in(excludedIds)),
                    cb.or(cb.exists(tagMatch), keywordMatch));
        };
        return bookRepository.findAll(specification, PageRequest.of(0, Math.max(limit * 4, 12)))
                .getContent()
                .stream()
                .filter(book -> !seenTitles.contains(book.getTitle()))
                .limit(limit)
                .toList();
    }

    private String planReply(List<ShelfItem> shelfItems,
                             List<RecommendationItemResponse> candidates,
                             Set<String> seenTitles) {
        List<String> picks = new ArrayList<>();
        for (ShelfItem item : shelfItems) {
            if (picks.size() < 2 && !picks.contains(item.getBook().getTitle())) {
                picks.add(item.getBook().getTitle());
            }
        }
        for (RecommendationItemResponse candidate : candidates) {
            if (picks.size() >= 3) {
                break;
            }
            String title = candidate.book().title();
            if (!picks.contains(title) && !seenTitles.contains(title)) {
                picks.add(title);
            }
        }
        if (picks.isEmpty()) {
            return "想规划一周的阅读计划，可以先告诉我手上想读的书，"
                    + "或者去首页的「中文经典」里挑 2–3 本再来找我。";
        }
        String[] ranges = {"第 1–2 天", "第 3–4 天", "第 5–7 天"};
        StringBuilder reply = new StringBuilder("帮你排一个简单的 7 天阅读计划：\n\n");
        for (int index = 0; index < picks.size(); index++) {
            reply.append(index + 1).append(". ").append(ranges[index])
                    .append("：读《").append(picks.get(index)).append("》，每天 20–30 分钟。\n");
        }
        reply.append("\n读的时候如果觉得节奏太快或太慢，随时告诉我，我再帮你调整。");
        return reply.toString();
    }

    private String recentGenre(List<AiChatMessage> history) {
        for (int index = history.size() - 1; index >= 0; index--) {
            AiChatMessage message = history.get(index);
            if (!"user".equals(message.role()) || message.content() == null) {
                continue;
            }
            String content = message.content();
            if (MORE_INTENT.matcher(content).find()) {
                continue;
            }
            String genre = detectGenre(content);
            if (genre != null) {
                return genre;
            }
        }
        return null;
    }

    private String lastUserMessage(List<AiChatMessage> history) {
        for (int index = history.size() - 1; index >= 0; index--) {
            AiChatMessage message = history.get(index);
            if ("user".equals(message.role()) && message.content() != null) {
                return message.content();
            }
        }
        return "";
    }

    private List<AiChatMessage> priorMessages(List<AiChatMessage> history) {
        if (history.isEmpty()) {
            return List.of();
        }
        AiChatMessage last = history.get(history.size() - 1);
        if ("user".equals(last.role())) {
            return history.subList(0, history.size() - 1);
        }
        return history;
    }

    private String detectGenre(String message) {
        return GENRE_TAGS.keySet().stream()
                .filter(message::contains)
                .sorted(Comparator.comparingInt(String::length).reversed())
                .findFirst()
                .orElse(null);
    }

    private Set<String> mentionedTitles(List<AiChatMessage> history) {
        Set<String> titles = new HashSet<>();
        for (AiChatMessage message : history) {
            if (message.content() == null) {
                continue;
            }
            Matcher matcher = TITLE_PATTERN.matcher(message.content());
            while (matcher.find()) {
                titles.add(matcher.group(1).trim());
            }
        }
        return titles;
    }

    private String candidateAuthors(BookResponse book) {
        return book.authors().isEmpty() ? "佚名" : String.join(" / ", book.authors());
    }

    private String reasonFor(Book book) {
        String tag = book.getTags().stream()
                .map(Tag::getName)
                .map(this::translateTag)
                .filter(name -> name != null && !name.isBlank())
                .sorted()
                .findFirst()
                .orElse("");
        if (!tag.isEmpty()) {
            return "，标签：" + tag + "。";
        }
        String description = descriptionSentence(book.getDescription(), 60);
        return hasEnglish(description) ? "，站内相关题材。" : "，" + description;
    }

    private String chineseReason(RecommendationItemResponse item) {
        String reason = item.reason();
        if (reason == null || reason.isBlank()) {
            return "站内推荐";
        }
        if (reason.startsWith("同主题：")) {
            String translated = translateTag(reason.substring("同主题：".length()));
            return translated == null ? "同题材推荐" : "同主题：" + translated;
        }
        if (reason.startsWith("读过 ") && reason.endsWith(" 的作品")) {
            String author = reason.substring("读过 ".length(), reason.length() - " 的作品".length());
            return hasEnglish(author) ? "和你的阅读偏好相近" : reason;
        }
        return hasEnglish(reason) ? "与你的书架题材相近" : reason;
    }

    private boolean hasEnglish(String text) {
        return text != null && text.matches(".*[A-Za-z].*");
    }

    private String translateTag(String tag) {
        if (tag == null) {
            return null;
        }
        String normalized = tag.trim();
        if (normalized.isEmpty()) {
            return null;
        }
        String lower = normalized.toLowerCase(Locale.ROOT);
        String exact = TAG_LABELS.get(lower);
        if (exact != null) {
            return exact;
        }
        if (normalized.matches(".*[\\u4e00-\\u9fff].*")) {
            return normalized;
        }
        if (lower.startsWith("china -- social life")) {
            return "中国社会风俗";
        }
        if (lower.startsWith("china -- history") || lower.startsWith("china history")) {
            return "中国历史";
        }
        if (lower.startsWith("china ") || lower.startsWith("chinese ")) {
            return "中国题材";
        }
        if (lower.contains("history")) {
            return "历史";
        }
        if (lower.contains("poetry")) {
            return "诗歌";
        }
        if (lower.contains("fiction") || lower.contains("novel")) {
            return "小说";
        }
        if (lower.contains("biograph")) {
            return "传记";
        }
        if (lower.contains("religio") || lower.contains("spiritual")) {
            return "宗教";
        }
        if (lower.contains("philosoph")) {
            return "哲学";
        }
        if (lower.contains("children")) {
            return "儿童";
        }
        if (lower.contains("science")) {
            return "科学";
        }
        if (lower.contains("drama") || lower.contains("plays")) {
            return "戏剧";
        }
        if (lower.contains("travel")) {
            return "游记";
        }
        if (lower.contains("essay") || lower.contains("letter")) {
            return "随笔";
        }
        if (lower.contains("short")) {
            return "短篇";
        }
        if (lower.contains("myth") || lower.contains("legend") || lower.contains("folklore")) {
            return "神话传说";
        }
        if (lower.contains("adventure")) {
            return "冒险";
        }
        if (lower.contains("romance") || lower.contains("love")) {
            return "爱情";
        }
        if (lower.contains("crime") || lower.contains("mystery") || lower.contains("thriller")) {
            return "悬疑推理";
        }
        if (lower.contains("war")) {
            return "战争";
        }
        if (lower.contains("politic")) {
            return "政治";
        }
        if (lower.contains("humour") || lower.contains("humor")) {
            return "幽默";
        }
        if (lower.contains("educat") || lower.contains("teaching")) {
            return "教育";
        }
        return null;
    }

    private static Map<String, String> createTagLabels() {
        Map<String, String> labels = new HashMap<>();
        labels.put("novels", "小说");
        labels.put("british literature", "英国文学");
        labels.put("american literature", "美国文学");
        labels.put("philosophy & ethics", "哲学伦理");
        labels.put("philosophy, chinese", "中国哲学");
        labels.put("poetry", "诗歌");
        labels.put("adventure", "冒险");
        labels.put("adventure stories", "冒险故事");
        labels.put("mythology, legends & folklore", "神话传说");
        labels.put("essays, letters & speeches", "随笔演讲");
        labels.put("classics of literature", "经典文学");
        labels.put("historical novels", "历史小说");
        labels.put("historical fiction", "历史小说");
        labels.put("children & young adult reading", "青少年阅读");
        labels.put("short stories", "短篇");
        labels.put("short stories, chinese", "中文短篇");
        labels.put("science-fiction & fantasy", "科幻奇幻");
        labels.put("science fiction", "科幻");
        labels.put("fantasy", "奇幻");
        labels.put("fantasy fiction", "奇幻");
        labels.put("religion/spirituality", "宗教灵性");
        labels.put("humour", "幽默");
        labels.put("humor", "幽默");
        labels.put("biographies", "传记");
        labels.put("children's literature", "儿童文学");
        labels.put("history - other", "历史");
        labels.put("history - american", "美国历史");
        labels.put("history - ancient", "古代历史");
        labels.put("history - warfare", "战争史");
        labels.put("history - royalty", "王室历史");
        labels.put("history - medieval/middle ages", "中世纪史");
        labels.put("history - early modern (c. 1450-1750)", "近代早期史");
        labels.put("history - modern (1750+)", "近现代史");
        labels.put("romance", "爱情");
        labels.put("love stories", "爱情");
        labels.put("crime, thrillers and mystery", "悬疑推理");
        labels.put("plays/films/dramas", "戏剧");
        labels.put("travel writing", "游记");
        labels.put("politics", "政治");
        labels.put("conduct of life", "处世");
        labels.put("taoism", "道家");
        labels.put("teaching & education", "教育");
        labels.put("chinese fiction", "中国小说");
        labels.put("chinese drama", "中国戏曲");
        labels.put("chinese classics", "中国经典");
        labels.put("chinese fiction -- qing dynasty, 1644-1912", "清代小说");
        labels.put("chinese fiction -- ming dynasty, 1368-1644", "明代小说");
        labels.put("chinese poetry -- tang dynasty, 618-907", "唐诗");
        labels.put("chinese poetry", "中国诗歌");
        labels.put("ci (chinese poetry)", "词");
        labels.put("shi jing", "诗经");
        labels.put("ethics -- china", "中国伦理");
        labels.put("legends -- china", "中国传说");
        labels.put("china -- social life and customs -- 1644-1912 -- fiction", "中国社会风俗");
        labels.put("china -- history -- song dynasty, 960-1279 -- anecdotes", "宋代历史");
        labels.put("china -- history -- tang dynasty, 618-907 -- fiction", "唐代历史");
        labels.put("china -- history -- anecdotes", "中国历史");
        labels.put("china -- history", "中国历史");
        return labels;
    }

    private static Map<String, List<String>> createGenreTags() {
        Map<String, List<String>> genres = new LinkedHashMap<>();
        genres.put("科幻", List.of("science fiction", "science-fiction & fantasy"));
        genres.put("奇幻", List.of("fantasy", "fantasy fiction", "science-fiction & fantasy"));
        genres.put("悬疑", List.of("crime, thrillers and mystery"));
        genres.put("推理", List.of("crime, thrillers and mystery"));
        genres.put("侦探", List.of("crime, thrillers and mystery"));
        genres.put("犯罪", List.of("crime, thrillers and mystery"));
        genres.put("言情", List.of("romance", "love stories"));
        genres.put("爱情", List.of("romance", "love stories"));
        genres.put("历史小说", List.of("historical novels", "historical fiction"));
        genres.put("历史", List.of(
                "historical novels", "historical fiction", "history - other",
                "history - ancient", "history - modern (1750+)", "history - early modern (c. 1450-1750)",
                "history - medieval/middle ages", "history - warfare", "history - american",
                "history - royalty"));
        genres.put("武侠", List.of());
        genres.put("诗歌", List.of("poetry"));
        genres.put("哲学", List.of("philosophy & ethics", "philosophy, chinese"));
        genres.put("短篇", List.of("short stories", "short stories, chinese"));
        genres.put("散文", List.of("essays, letters & speeches"));
        genres.put("随笔", List.of("essays, letters & speeches"));
        genres.put("童话", List.of("children's literature", "children & young adult reading"));
        genres.put("儿童", List.of("children's literature", "children & young adult reading"));
        genres.put("神话", List.of("mythology, legends & folklore"));
        genres.put("传说", List.of("mythology, legends & folklore"));
        genres.put("传记", List.of("biographies"));
        genres.put("戏剧", List.of("plays/films/dramas"));
        genres.put("冒险", List.of("adventure", "adventure stories"));
        genres.put("宗教", List.of("religion/spirituality"));
        genres.put("政治", List.of("politics"));
        genres.put("军事", List.of("history - warfare"));
        genres.put("战争", List.of("history - warfare"));
        genres.put("游记", List.of("travel writing"));
        genres.put("古典", List.of("classics of literature", "best books ever listings"));
        genres.put("经典", List.of("classics of literature", "best books ever listings"));
        genres.put("名著", List.of("classics of literature", "best books ever listings"));
        genres.put("外国文学", List.of("british literature", "american literature"));
        genres.put("西方文学", List.of("british literature", "american literature"));
        genres.put("英国文学", List.of("british literature"));
        genres.put("美国文学", List.of("american literature"));
        genres.put("中国古典小说", List.of(
                "chinese fiction", "chinese fiction -- qing dynasty, 1644-1912",
                "chinese fiction -- ming dynasty, 1368-1644"));
        genres.put("古典小说", List.of(
                "chinese fiction", "chinese fiction -- qing dynasty, 1644-1912",
                "chinese fiction -- ming dynasty, 1368-1644"));
        genres.put("小说", List.of("novels", "chinese fiction", "historical novels", "short stories"));
        genres.put("现代文学", List.of());
        return genres;
    }

    private boolean isGreeting(String message) {
        return message.trim().toLowerCase().replaceAll("[\\s！!。.~～]+$", "")
                .matches("^(你好|您好|hi|hello|嗨|哈喽|在吗)");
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

    private String translatedTags(Book book) {
        return book.getTags().stream()
                .map(Tag::getName)
                .map(this::translateTag)
                .filter(name -> name != null && !name.isBlank())
                .distinct()
                .sorted()
                .limit(4)
                .reduce((left, right) -> left + "、" + right)
                .orElse("");
    }

    private String translatedTags(BookResponse book) {
        return book.tags().stream()
                .map(this::translateTag)
                .filter(name -> name != null && !name.isBlank())
                .distinct()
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
