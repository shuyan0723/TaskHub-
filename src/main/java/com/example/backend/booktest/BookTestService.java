package com.example.backend.booktest;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.book.Book;
import com.example.backend.book.BookService;
import com.example.backend.booktest.dto.BookTestRequest;
import com.example.backend.booktest.dto.BookTestResultResponse;
import com.example.backend.booktest.dto.RecommendedBookResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

@Service
public class BookTestService {

    private static final Map<String, Map<String, Integer>> PAGE_WEIGHTS = Map.of(
            "renjian", Map.of("thought", 2, "classical", 2),
            "shishuo", Map.of("people", 2, "freedom", 2, "classical", 2),
            "libai", Map.of("freedom", 2, "classical", 2, "imagination", 1)
    );
    private static final Map<String, String> PAGE_BOOK_KEYWORD = Map.of(
            "renjian", "人间词话",
            "shishuo", "世说新语",
            "libai", "李太白集"
    );
    private static final Map<String, Map<String, Integer>> PERSONALITY_WEIGHTS = Map.of(
            "slow", Map.of("quiet", 3, "thought", 1, "healing", 1),
            "forward", Map.of("action", 3, "freedom", 2),
            "clear", Map.of("thought", 3, "action", 2)
    );
    private static final Map<String, Map<String, Integer>> READING_WEIGHTS = Map.of(
            "world", Map.of("imagination", 3, "freedom", 2, "classical", 1),
            "life", Map.of("people", 3, "healing", 2, "history", 1),
            "meaning", Map.of("thought", 3, "quiet", 2)
    );
    private static final Map<String, Map<String, Integer>> PERSONA_WEIGHTS = Map.of(
            "sushi", Map.of("people", 2, "healing", 2, "freedom", 2),
            "libai", Map.of("freedom", 3, "classical", 2, "imagination", 1),
            "luxun", Map.of("thought", 3, "people", 2, "action", 1),
            "wangyangming", Map.of("action", 3, "thought", 2),
            "liqingzhao", Map.of("people", 2, "classical", 2, "quiet", 2),
            "taoyuanming", Map.of("quiet", 2, "freedom", 2, "classical", 1)
    );
    private static final Map<String, Map<String, Map<String, Integer>>> TRAIT_WEIGHTS = Map.of(
            "sushi", Map.of(
                    "sushi_kuoda", Map.of("healing", 2, "freedom", 2),
                    "sushi_caihua", Map.of("classical", 2, "thought", 1),
                    "sushi_youqu", Map.of("people", 2, "freedom", 1)
            ),
            "libai", Map.of(
                    "libai_ziyou", Map.of("freedom", 3),
                    "libai_langman", Map.of("imagination", 2, "classical", 2),
                    "libai_caihua", Map.of("classical", 2, "thought", 1)
            ),
            "luxun", Map.of(
                    "luxun_qingxing", Map.of("thought", 3),
                    "luxun_xili", Map.of("thought", 2, "action", 1),
                    "luxun_shenqing", Map.of("people", 3)
            ),
            "wangyangming", Map.of(
                    "wym_duding", Map.of("action", 3),
                    "wym_tongtou", Map.of("thought", 2, "quiet", 1),
                    "wym_xingdong", Map.of("action", 3, "people", 1)
            ),
            "liqingzhao", Map.of(
                    "lqz_xini", Map.of("people", 2, "quiet", 2),
                    "lqz_caiqing", Map.of("classical", 2, "people", 1),
                    "lqz_jianren", Map.of("action", 2, "healing", 2)
            ),
            "taoyuanming", Map.of(
                    "tym_danbo", Map.of("quiet", 3),
                    "tym_ziyou", Map.of("freedom", 3),
                    "tym_zhenshuai", Map.of("people", 2, "freedom", 1)
            )
    );
    private static final Map<String, String> PERSON_BOOK_KEYWORD = Map.of(
            "sushi", "东坡志林",
            "libai", "李太白集",
            "luxun", "呐喊",
            "wangyangming", "传习录",
            "liqingzhao", "诗经"
    );
    private static final Map<String, String> DIMENSION_LABELS = Map.of(
            "quiet", "安静",
            "healing", "治愈",
            "thought", "清醒",
            "people", "人物",
            "classical", "古典",
            "freedom", "自由",
            "imagination", "想象",
            "action", "笃定",
            "history", "厚重"
    );
    private static final List<BookRule> BOOK_RULES = List.of(
            new BookRule("东坡志林", "看苏轼如何在日常里安顿自己",
                    Map.of("people", 2, "healing", 2, "freedom", 2)),
            new BookRule("李太白集", "把自由和浪漫读到心里",
                    Map.of("freedom", 3, "classical", 2, "imagination", 1)),
            new BookRule("呐喊", "给想看清世界的人",
                    Map.of("thought", 3, "people", 2, "action", 1)),
            new BookRule("朝花夕拾", "在回忆里找回温柔",
                    Map.of("people", 2, "healing", 2, "quiet", 2)),
            new BookRule("人间词话", "学会读懂文字背后的情绪",
                    Map.of("classical", 2, "thought", 2)),
            new BookRule("世说新语", "看魏晋人物的风度与真率",
                    Map.of("people", 2, "classical", 2, "freedom", 2)),
            new BookRule("传习录", "把想明白的事变成行动",
                    Map.of("action", 3, "thought", 2)),
            new BookRule("论语", "在简单的话里找到安身立命",
                    Map.of("thought", 2, "people", 2, "classical", 2)),
            new BookRule("浮生六记", "在平凡生活里发现可爱",
                    Map.of("people", 2, "healing", 2, "quiet", 2)),
            new BookRule("诗经", "读最早的诗意与心事",
                    Map.of("classical", 2, "people", 2, "quiet", 1)),
            new BookRule("唐诗三百首", "在诗里找到开阔和浪漫",
                    Map.of("classical", 2, "freedom", 2, "imagination", 2)),
            new BookRule("史记", "读人物，也读时代的重量",
                    Map.of("history", 3, "people", 2, "thought", 1)),
            new BookRule("红楼梦", "进入一个细腻又辽阔的世界",
                    Map.of("people", 3, "imagination", 2, "classical", 1)),
            new BookRule("聊斋志异", "让想象力离开现实一会儿",
                    Map.of("imagination", 3, "classical", 2)),
            new BookRule("庄子", "学会换个角度看世界",
                    Map.of("freedom", 3, "thought", 2, "imagination", 2))
    );

    private final BookTestBookRepository bookRepository;
    private final BookService bookService;

    public BookTestService(BookTestBookRepository bookRepository, BookService bookService) {
        this.bookRepository = bookRepository;
        this.bookService = bookService;
    }

    @Transactional(readOnly = true)
    public BookTestResultResponse recommend(BookTestRequest request) {
        Map<String, Integer> scores = new HashMap<>();
        addWeights(scores, require(PAGE_WEIGHTS, request.getBookPageKey(), "书页"));
        addWeights(scores, require(PERSONALITY_WEIGHTS, request.getPersonalityKey(), "性格"));
        addWeights(scores, require(READING_WEIGHTS, request.getReadingPreferenceKey(), "阅读偏好"));
        addWeights(scores, require(PERSONA_WEIGHTS, request.getPersonaKey(), "名人"));

        Map<String, Map<String, Integer>> traitMap =
                TRAIT_WEIGHTS.get(request.getPersonaKey());
        if (traitMap == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "测试答案不合法");
        }
        Map<String, Integer> traitWeights = traitMap.get(request.getTraitKey());
        if (traitWeights == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "测试答案不合法");
        }
        addWeights(scores, traitWeights);

        String pageKeyword = PAGE_BOOK_KEYWORD.get(request.getBookPageKey());
        String personKeyword = PERSON_BOOK_KEYWORD.get(request.getPersonaKey());

        List<ScoredBookRule> scoredRules = new ArrayList<>();
        for (int i = 0; i < BOOK_RULES.size(); i++) {
            BookRule rule = BOOK_RULES.get(i);
            List<Book> matches = bookRepository
                    .findTop5ByTitleContainingIgnoreCaseOrderByIdAsc(rule.keyword());
            if (matches.isEmpty()) {
                continue;
            }
            int score = scoreBook(rule, scores);
            if (rule.keyword().equals(pageKeyword)) {
                score += 8;
            }
            if (rule.keyword().equals(personKeyword)) {
                score += 5;
            }
            scoredRules.add(new ScoredBookRule(rule, matches.get(0), score, i));
        }
        scoredRules.sort((left, right) -> {
            int byScore = Integer.compare(right.score(), left.score());
            return byScore != 0 ? byScore : Integer.compare(left.order(), right.order());
        });

        Set<Long> usedBookIds = new HashSet<>();
        List<RecommendedBookResponse> books = new ArrayList<>();
        for (ScoredBookRule scored : scoredRules) {
            if (books.size() >= 3) {
                break;
            }
            if (!usedBookIds.add(scored.book().getId())) {
                continue;
            }
            books.add(new RecommendedBookResponse(
                    bookService.toResponse(scored.book()),
                    scored.rule().reason()
            ));
        }
        if (books.size() < 3) {
            for (Book fallback : bookRepository.findTop20ByLanguageOrderByIdAsc("zh")) {
                if (books.size() >= 3) {
                    break;
                }
                if (!usedBookIds.add(fallback.getId())) {
                    continue;
                }
                books.add(new RecommendedBookResponse(
                        bookService.toResponse(fallback),
                        "这本书也很适合此刻的你"
                ));
            }
        }

        List<String> keywords = new ArrayList<>();
        scores.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(
                        Comparator.reverseOrder()))
                .limit(3)
                .forEach(entry -> keywords.add(
                        DIMENSION_LABELS.getOrDefault(entry.getKey(), entry.getKey())));
        return new BookTestResultResponse(keywords, books);
    }

    private void addWeights(Map<String, Integer> scores, Map<String, Integer> weights) {
        for (Map.Entry<String, Integer> entry : weights.entrySet()) {
            scores.merge(entry.getKey(), entry.getValue(), Integer::sum);
        }
    }

    private int scoreBook(BookRule rule, Map<String, Integer> scores) {
        int total = 0;
        for (Map.Entry<String, Integer> entry : rule.weights().entrySet()) {
            total += entry.getValue() * scores.getOrDefault(entry.getKey(), 0);
        }
        return total;
    }

    private <T> T require(Map<String, T> map, String key, String label) {
        T value = key == null ? null : map.get(key);
        if (value == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, label + "答案不合法");
        }
        return value;
    }

    private record BookRule(String keyword, String reason, Map<String, Integer> weights) {
    }

    private record ScoredBookRule(BookRule rule, Book book, int score, int order) {
    }
}
