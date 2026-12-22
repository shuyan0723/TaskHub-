package com.example.backend.recommendation;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.BookService;
import com.example.backend.book.dto.BookResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.recommendation.dto.RecommendationItemResponse;
import com.example.backend.recommendation.dto.RecommendationResponse;
import com.example.backend.shelf.ShelfItem;
import com.example.backend.shelf.ShelfItemRepository;

/**
 * 先做书架标签/作者相似度推荐：从用户书架提取主题标签、作者和语言，
 * 从书库中找相似书，排除已经在书架里的书；没有书架时回退到首页推荐流。
 */
@Service
public class RecommendationService {

    private static final int CANDIDATE_LIMIT = 240;
    private static final Set<String> NO_MATCH = Set.of("__none__");

    private final ShelfItemRepository shelfItemRepository;
    private final BookRepository bookRepository;
    private final BookService bookService;

    public RecommendationService(ShelfItemRepository shelfItemRepository,
                                 BookRepository bookRepository,
                                 BookService bookService) {
        this.shelfItemRepository = shelfItemRepository;
        this.bookRepository = bookRepository;
        this.bookService = bookService;
    }

    @Transactional(readOnly = true)
    public RecommendationResponse recommend(Long userId, int page, int size) {
        if (page < 0 || size < 1 || size > 20) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "分页参数不合法");
        }
        List<ShelfItem> shelfItems = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId);
        if (shelfItems.isEmpty()) {
            return fallback(page, size);
        }

        Set<Long> shelfBookIds = new HashSet<>();
        Set<String> tags = new HashSet<>();
        Set<String> authors = new HashSet<>();
        Set<String> languages = new HashSet<>();
        for (ShelfItem item : shelfItems) {
            Book book = item.getBook();
            shelfBookIds.add(book.getId());
            if (book.getLanguage() != null) {
                languages.add(book.getLanguage().toLowerCase());
            }
            book.getTags().forEach(tag -> tags.add(tag.getName()));
            book.getAuthors().forEach(author -> authors.add(author.getName()));
        }

        List<Book> candidates = bookRepository.findRecommendationCandidates(
                shelfBookIds,
                tags.isEmpty() ? NO_MATCH : tags,
                authors.isEmpty() ? NO_MATCH : authors,
                PageRequest.of(0, CANDIDATE_LIMIT)
        );
        List<ScoredBook> scored = candidates.stream()
                .map(book -> score(book, tags, authors, languages))
                .filter(item -> item.score() > 0)
                .sorted(Comparator.comparingInt(ScoredBook::score).reversed()
                        .thenComparing(item -> isChinese(item.book().getLanguage()) ? 0 : 1)
                        .thenComparing(item -> item.book().getId(), Comparator.reverseOrder()))
                .toList();

        if (scored.isEmpty()) {
            return fallback(page, size);
        }

        int from = Math.min(page * size, scored.size());
        int to = Math.min(from + size, scored.size());
        List<RecommendationItemResponse> items = scored.subList(from, to).stream()
                .map(item -> new RecommendationItemResponse(
                        bookService.toResponse(item.book()), item.reason()))
                .toList();
        return new RecommendationResponse(
                items,
                page,
                size,
                scored.size(),
                (long) (page + 1) * size < scored.size()
        );
    }

    private RecommendationResponse fallback(int page, int size) {
        PageResponse<BookResponse> pageResponse =
                bookService.homeFeed(page, size, null, null, null);
        List<RecommendationItemResponse> items = pageResponse.getContent().stream()
                .map(book -> new RecommendationItemResponse(book, "热门推荐"))
                .toList();
        return new RecommendationResponse(
                items,
                page,
                size,
                pageResponse.getTotalElements(),
                pageResponse.getPage() + 1 < pageResponse.getTotalPages()
        );
    }

    private ScoredBook score(Book book, Set<String> tags, Set<String> authors, Set<String> languages) {
        List<String> matchedTags = book.getTags().stream()
                .map(tag -> tag.getName())
                .filter(tags::contains)
                .toList();
        List<String> matchedAuthors = book.getAuthors().stream()
                .map(author -> author.getName())
                .filter(authors::contains)
                .toList();
        boolean sameLanguage = book.getLanguage() != null
                && languages.contains(book.getLanguage().toLowerCase());
        int score = matchedTags.size() * 3
                + matchedAuthors.size() * 2
                + (sameLanguage ? 1 : 0);

        String reason;
        if (!matchedTags.isEmpty()) {
            reason = "同主题：" + matchedTags.stream().sorted().findFirst().orElse("");
        } else if (!matchedAuthors.isEmpty()) {
            reason = "读过 " + matchedAuthors.stream().sorted().findFirst().orElse("") + " 的作品";
        } else {
            reason = "同语言推荐";
        }
        return new ScoredBook(book, score, reason);
    }

    private boolean isChinese(String language) {
        return language != null && language.toLowerCase().startsWith("zh");
    }

    private record ScoredBook(Book book, int score, String reason) {
    }
}
