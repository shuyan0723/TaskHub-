package com.example.backend.readingstats;

import java.io.IOException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.example.backend.reward.ReadingDaily;
import com.example.backend.reward.ReadingDailyRepository;
import com.example.backend.security.LoginUser;
import com.example.backend.shelf.ReadingProgress;
import com.example.backend.shelf.ReadingProgressRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * 阅读奖励上报成功后，把本次新增的阅读时长和金币归属到用户最近阅读的书。
 * 这样不需要修改阅读器上报协议，也能按书统计阅读明细。
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class ReadingRewardStatsFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(ReadingRewardStatsFilter.class);
    private static final String REWARD_READING_PATH = "/api/rewards/reading";
    private static final Pattern BOOK_CHAPTERS_PATH =
            Pattern.compile("^/api/books/(\\d+)/chapters(?:/\\d+)?$");
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");

    private final ReadingDailyRepository readingDailyRepository;
    private final ReadingProgressRepository readingProgressRepository;
    private final ReadingStatsService readingStatsService;

    public ReadingRewardStatsFilter(ReadingDailyRepository readingDailyRepository,
                                    ReadingProgressRepository readingProgressRepository,
                                    ReadingStatsService readingStatsService) {
        this.readingDailyRepository = readingDailyRepository;
        this.readingProgressRepository = readingProgressRepository;
        this.readingStatsService = readingStatsService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {
        boolean readingRewardRequest = "POST".equalsIgnoreCase(request.getMethod())
                && REWARD_READING_PATH.equals(request.getRequestURI());
        Matcher bookMatcher = BOOK_CHAPTERS_PATH.matcher(request.getRequestURI());
        boolean bookChaptersRequest = "GET".equalsIgnoreCase(request.getMethod())
                && bookMatcher.matches();
        if (!readingRewardRequest && !bookChaptersRequest) {
            filterChain.doFilter(request, response);
            return;
        }

        Long userId = currentUserId();
        if (bookChaptersRequest) {
            Long bookId = parseBookId(bookMatcher.group(1));
            filterChain.doFilter(request, response);
            if (userId != null && bookId != null && response.getStatus() < 400) {
                try {
                    readingStatsService.markActiveBook(userId, bookId);
                } catch (RuntimeException ex) {
                    log.warn("Failed to mark active reading book: {}", ex.getMessage());
                }
            }
            return;
        }

        LocalDate today = LocalDate.now(ZONE);
        long beforeSeconds = 0;
        long beforeCoins = 0;
        if (userId != null) {
            ReadingDaily before = readingDailyRepository
                    .findByUserIdAndReadingDate(userId, today)
                    .orElse(null);
            if (before != null) {
                beforeSeconds = before.getReadingSeconds();
                beforeCoins = before.getCoinsEarned();
            }
        }

        filterChain.doFilter(request, response);

        if (userId == null || response.getStatus() >= 400) {
            return;
        }
        ReadingDaily after = readingDailyRepository
                .findByUserIdAndReadingDate(userId, today)
                .orElse(null);
        long deltaSeconds = Math.max(0,
                (after == null ? 0 : after.getReadingSeconds()) - beforeSeconds);
        long deltaCoins = Math.max(0,
                (after == null ? 0 : after.getCoinsEarned()) - beforeCoins);
        if (deltaSeconds <= 0) {
            return;
        }
        try {
            Long bookId = readingStatsService.findActiveBook(userId);
            if (bookId == null) {
                List<ReadingProgress> progressList =
                        readingProgressRepository.findByUserIdOrderByUpdatedAtDesc(userId);
                if (progressList.isEmpty()) {
                    return;
                }
                bookId = progressList.get(0).getBookId();
            }
            readingStatsService.record(userId, bookId, deltaSeconds, deltaCoins);
        } catch (RuntimeException ex) {
            log.warn("Failed to record per-book reading stats: {}", ex.getMessage());
        }
    }

    private Long currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !(authentication.getPrincipal() instanceof LoginUser loginUser)) {
            return null;
        }
        return loginUser.getUserId();
    }

    private Long parseBookId(String value) {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            return null;
        }
    }
}
