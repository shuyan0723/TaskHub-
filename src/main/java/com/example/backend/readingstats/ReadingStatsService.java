package com.example.backend.readingstats;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.BookService;
import com.example.backend.readingstats.dto.ReadingBookItemResponse;
import com.example.backend.readingstats.dto.ReadingStatsResponse;
import com.example.backend.reward.ReadingDaily;
import com.example.backend.reward.ReadingDailyRepository;
import com.example.backend.shelf.ReadingProgress;
import com.example.backend.shelf.ReadingProgressRepository;

@Service
public class ReadingStatsService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");

    private final BookReadingStatRepository statRepository;
    private final ReadingActiveBookRepository activeBookRepository;
    private final ReadingProgressRepository progressRepository;
    private final ReadingDailyRepository readingDailyRepository;
    private final BookRepository bookRepository;
    private final BookService bookService;

    public ReadingStatsService(BookReadingStatRepository statRepository,
                               ReadingActiveBookRepository activeBookRepository,
                               ReadingProgressRepository progressRepository,
                               ReadingDailyRepository readingDailyRepository,
                               BookRepository bookRepository,
                               BookService bookService) {
        this.statRepository = statRepository;
        this.activeBookRepository = activeBookRepository;
        this.progressRepository = progressRepository;
        this.readingDailyRepository = readingDailyRepository;
        this.bookRepository = bookRepository;
        this.bookService = bookService;
    }

    @Transactional
    public void markActiveBook(Long userId, Long bookId) {
        if (userId == null || bookId == null || bookId <= 0) {
            return;
        }
        ReadingActiveBook activeBook = activeBookRepository.findById(userId)
                .orElseGet(() -> {
                    ReadingActiveBook created = new ReadingActiveBook();
                    created.setUserId(userId);
                    return created;
                });
        activeBook.setBookId(bookId);
        activeBookRepository.saveAndFlush(activeBook);
    }

    @Transactional(readOnly = true)
    public Long findActiveBook(Long userId) {
        return activeBookRepository.findById(userId)
                .map(ReadingActiveBook::getBookId)
                .orElse(null);
    }

    @Transactional
    public void record(Long userId, Long bookId, long seconds, long coins) {
        if (seconds <= 0 || bookId == null || bookId <= 0) {
            return;
        }
        BookReadingStat stat = statRepository.findByUserIdAndBookId(userId, bookId)
                .orElseGet(() -> {
                    BookReadingStat created = new BookReadingStat();
                    created.setUserId(userId);
                    created.setBookId(bookId);
                    return created;
                });
        stat.setReadingSeconds(stat.getReadingSeconds() + seconds);
        stat.setCoinsEarned(stat.getCoinsEarned() + Math.max(0, coins));
        stat.setLastReadAt(Instant.now());
        statRepository.saveAndFlush(stat);
    }

    @Transactional(readOnly = true)
    public ReadingStatsResponse summary(Long userId) {
        List<ReadingProgress> progressList =
                progressRepository.findByUserIdOrderByUpdatedAtDesc(userId);
        Map<Long, ReadingProgress> progressByBook = new LinkedHashMap<>();
        for (ReadingProgress progress : progressList) {
            progressByBook.putIfAbsent(progress.getBookId(), progress);
        }
        List<BookReadingStat> stats = statRepository.findByUserIdOrderByLastReadAtDesc(userId);
        Map<Long, BookReadingStat> statByBook = new HashMap<>();
        for (BookReadingStat stat : stats) {
            statByBook.put(stat.getBookId(), stat);
        }

        Set<Long> bookIds = new LinkedHashSet<>();
        bookIds.addAll(progressByBook.keySet());
        bookIds.addAll(statByBook.keySet());

        List<ReadingBookItemResponse> items = new ArrayList<>();
        long totalSeconds = 0;
        long totalCoins = 0;
        for (Long bookId : bookIds) {
            Book book = bookRepository.findById(bookId).orElse(null);
            if (book == null) {
                continue;
            }
            BookReadingStat stat = statByBook.get(bookId);
            ReadingProgress progress = progressByBook.get(bookId);
            long seconds = stat == null ? 0 : stat.getReadingSeconds();
            long coins = stat == null ? 0 : stat.getCoinsEarned();
            Instant lastReadAt = stat != null && stat.getLastReadAt() != null
                    ? stat.getLastReadAt()
                    : progress == null ? null : progress.getUpdatedAt();
            totalSeconds += seconds;
            totalCoins += coins;
            items.add(new ReadingBookItemResponse(
                    bookService.toResponse(book),
                    seconds,
                    coins,
                    lastReadAt
            ));
        }
        items.sort(Comparator.comparing(
                ReadingBookItemResponse::lastReadAt,
                Comparator.nullsLast(Comparator.reverseOrder())));

        ReadingDaily daily = readingDailyRepository
                .findByUserIdAndReadingDate(userId, LocalDate.now(ZONE))
                .orElse(null);
        long todaySeconds = daily == null ? 0 : daily.getReadingSeconds();
        return new ReadingStatsResponse(
                totalSeconds,
                totalCoins,
                todaySeconds,
                items.size(),
                items
        );
    }
}
