package com.example.backend.shelf;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.book.Book;
import com.example.backend.book.BookRepository;
import com.example.backend.book.BookService;
import com.example.backend.book.Chapter;
import com.example.backend.book.ChapterRepository;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.shelf.dto.ReadingProgressResponse;
import com.example.backend.shelf.dto.ReadingHistoryResponse;
import com.example.backend.shelf.dto.ShelfItemResponse;

@Service
public class ShelfService {

    private final ShelfItemRepository shelfItemRepository;
    private final ReadingProgressRepository progressRepository;
    private final BookRepository bookRepository;
    private final ChapterRepository chapterRepository;
    private final BookService bookService;

    public ShelfService(ShelfItemRepository shelfItemRepository,
                        ReadingProgressRepository progressRepository,
                        BookRepository bookRepository,
                        ChapterRepository chapterRepository,
                        BookService bookService) {
        this.shelfItemRepository = shelfItemRepository;
        this.progressRepository = progressRepository;
        this.bookRepository = bookRepository;
        this.chapterRepository = chapterRepository;
        this.bookService = bookService;
    }

    @Transactional(readOnly = true)
    public List<ShelfItemResponse> list(Long userId, ShelfStatus status) {
        List<ShelfItem> items = status == null
                ? shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId)
                : shelfItemRepository.findByUserIdAndStatusOrderByUpdatedAtDesc(userId, status);
        return items.stream().map(this::toShelfResponse).toList();
    }

    @Transactional(readOnly = true)
    public ShelfItemResponse getItem(Long userId, Long bookId) {
        return shelfItemRepository.findByUserIdAndBookId(userId, bookId)
                .map(this::toShelfResponse)
                .orElse(null);
    }

    @Transactional
    public ShelfItemResponse setStatus(Long userId, Long bookId, ShelfStatus status) {
        if (status == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "书架状态不能为空");
        }
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "书籍不存在"));
        ShelfItem item = shelfItemRepository.findByUserIdAndBookId(userId, bookId)
                .orElseGet(() -> {
                    ShelfItem created = new ShelfItem();
                    created.setUserId(userId);
                    return created;
                });
        item.setBook(book);
        item.setStatus(status);
        return toShelfResponse(shelfItemRepository.saveAndFlush(item));
    }

    @Transactional
    public void remove(Long userId, Long bookId) {
        shelfItemRepository.findByUserIdAndBookId(userId, bookId)
                .ifPresent(shelfItemRepository::delete);
    }

    @Transactional(readOnly = true)
    public ReadingProgressResponse getProgress(Long userId, Long bookId) {
        return progressRepository.findByUserIdAndBookId(userId, bookId)
                .map(this::toProgressResponse)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<ReadingHistoryResponse> listHistory(Long userId) {
        return progressRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(progress -> {
                    Book book = bookRepository.findById(progress.getBookId()).orElse(null);
                    if (book == null) {
                        return null;
                    }
                    String chapterTitle = chapterRepository.findById(progress.getChapterId())
                            .map(Chapter::getTitle)
                            .orElse(null);
                    return new ReadingHistoryResponse(
                            bookService.toResponse(book),
                            progress.getChapterId(),
                            progress.getChapterIndex(),
                            progress.getPageIndex(),
                            chapterTitle,
                            progress.getUpdatedAt()
                    );
                })
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    @Transactional
    public ReadingProgressResponse saveProgress(Long userId, Long bookId, Long chapterId, Integer pageIndex) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "书籍不存在"));
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "章节不存在"));
        if (!chapter.getBook().getId().equals(book.getId())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "章节不属于这本书");
        }

        ReadingProgress progress = progressRepository.findByUserIdAndBookId(userId, bookId)
                .orElseGet(() -> {
                    ReadingProgress created = new ReadingProgress();
                    created.setUserId(userId);
                    created.setBookId(bookId);
                    return created;
                });
        progress.setChapterId(chapterId);
        progress.setChapterIndex(chapter.getChapterIndex());
        progress.setPageIndex(pageIndex == null ? 0 : pageIndex);
        ReadingProgress saved = progressRepository.saveAndFlush(progress);

        ShelfItem item = shelfItemRepository.findByUserIdAndBookId(userId, bookId).orElse(null);
        if (item == null) {
            item = new ShelfItem();
            item.setUserId(userId);
            item.setBook(book);
            item.setStatus(ShelfStatus.READING);
            shelfItemRepository.save(item);
        } else if (item.getStatus() == ShelfStatus.WANT_TO_READ) {
            item.setStatus(ShelfStatus.READING);
            shelfItemRepository.save(item);
        }
        return toProgressResponse(saved, chapter);
    }

    private ShelfItemResponse toShelfResponse(ShelfItem item) {
        ReadingProgress progress = progressRepository
                .findByUserIdAndBookId(item.getUserId(), item.getBook().getId())
                .orElse(null);
        Integer chapterIndex = progress == null ? null : progress.getChapterIndex();
        String chapterTitle = progress == null ? null : chapterRepository
                .findById(progress.getChapterId())
                .map(Chapter::getTitle)
                .orElse(null);
        return new ShelfItemResponse(
                bookService.toResponse(item.getBook()),
                item.getStatus().name(),
                chapterIndex,
                chapterTitle,
                item.getUpdatedAt()
        );
    }

    private ReadingProgressResponse toProgressResponse(ReadingProgress progress) {
        String title = chapterRepository.findById(progress.getChapterId())
                .map(Chapter::getTitle)
                .orElse(null);
        return new ReadingProgressResponse(
                progress.getBookId(),
                progress.getChapterId(),
                progress.getChapterIndex(),
                progress.getPageIndex(),
                title,
                progress.getUpdatedAt()
        );
    }

    private ReadingProgressResponse toProgressResponse(ReadingProgress progress, Chapter chapter) {
        return new ReadingProgressResponse(
                progress.getBookId(),
                progress.getChapterId(),
                progress.getChapterIndex(),
                progress.getPageIndex(),
                chapter.getTitle(),
                progress.getUpdatedAt()
        );
    }
}
