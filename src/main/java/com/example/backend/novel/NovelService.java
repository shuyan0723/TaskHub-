package com.example.backend.novel;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.novel.dto.ChapterDetailResponse;
import com.example.backend.novel.dto.ChapterSummaryResponse;
import com.example.backend.novel.dto.CreateChapterRequest;
import com.example.backend.novel.dto.CreateNovelRequest;
import com.example.backend.novel.dto.NovelDetailResponse;
import com.example.backend.novel.dto.NovelSummaryResponse;
import com.example.backend.novel.dto.UpdateChapterRequest;
import com.example.backend.novel.dto.UpdateNovelRequest;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

@Service
public class NovelService {

    private static final int SQUARE_LIMIT = 50;

    private final NovelRepository novelRepository;
    private final NovelChapterRepository chapterRepository;
    private final NovelLikeRepository likeRepository;
    private final UserRepository userRepository;

    public NovelService(NovelRepository novelRepository,
                        NovelChapterRepository chapterRepository,
                        NovelLikeRepository likeRepository,
                        UserRepository userRepository) {
        this.novelRepository = novelRepository;
        this.chapterRepository = chapterRepository;
        this.likeRepository = likeRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<NovelSummaryResponse> myNovels(Long userId) {
        return novelRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(novel -> toSummary(novel, userId))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<NovelSummaryResponse> square(Long userId) {
        return novelRepository.findByStatusNotOrderByUpdatedAtDesc(NovelStatus.DRAFT).stream()
                .map(novel -> toSummary(novel, userId))
                .sorted((left, right) -> {
                    int byHeat = Long.compare(right.heat(), left.heat());
                    return byHeat != 0 ? byHeat : right.updatedAt().compareTo(left.updatedAt());
                })
                .limit(SQUARE_LIMIT)
                .toList();
    }

    @Transactional
    public NovelSummaryResponse create(Long userId, CreateNovelRequest request) {
        Novel novel = new Novel();
        novel.setUserId(userId);
        novel.setTitle(request.getTitle().trim());
        novel.setGenre(normalizeText(request.getGenre(), "其他"));
        novel.setSynopsis(normalizeNullable(request.getSynopsis()));
        novel.setStatus(request.getStatus() == null ? NovelStatus.ONGOING : request.getStatus());
        novel.setCoverColor(normalizeText(request.getCoverColor(), "blue"));
        novelRepository.saveAndFlush(novel);
        return toSummary(novel, userId);
    }

    @Transactional
    public NovelSummaryResponse update(Long userId, Long novelId, UpdateNovelRequest request) {
        Novel novel = requireOwnedNovel(userId, novelId);
        novel.setTitle(request.getTitle().trim());
        if (request.getGenre() != null) {
            novel.setGenre(normalizeText(request.getGenre(), "其他"));
        }
        if (request.getSynopsis() != null) {
            novel.setSynopsis(normalizeNullable(request.getSynopsis()));
        }
        if (request.getStatus() != null) {
            novel.setStatus(request.getStatus());
        }
        if (request.getCoverColor() != null) {
            novel.setCoverColor(normalizeText(request.getCoverColor(), "blue"));
        }
        novelRepository.saveAndFlush(novel);
        return toSummary(novel, userId);
    }

    @Transactional
    public void delete(Long userId, Long novelId) {
        Novel novel = requireOwnedNovel(userId, novelId);
        chapterRepository.deleteByNovelId(novelId);
        likeRepository.deleteByNovelId(novelId);
        novelRepository.delete(novel);
    }

    @Transactional
    public NovelDetailResponse detail(Long userId, Long novelId) {
        Novel novel = findNovel(novelId);
        boolean owner = novel.getUserId().equals(userId);
        if (!owner && novel.getStatus() == NovelStatus.DRAFT) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "小说不存在");
        }
        if (!owner) {
            novel.setViewCount(novel.getViewCount() + 1);
            novelRepository.saveAndFlush(novel);
        }
        List<NovelChapter> allChapters =
                chapterRepository.findByNovelIdOrderByChapterIndexAsc(novelId);
        List<NovelChapter> visibleChapters = owner
                ? allChapters
                : allChapters.stream()
                        .filter(chapter -> chapter.getStatus() == ChapterStatus.PUBLISHED)
                        .toList();
        NovelSummaryResponse summary = buildSummary(novel, userId, visibleChapters);
        List<ChapterSummaryResponse> chapters = visibleChapters.stream()
                .map(this::toChapterSummary)
                .toList();
        return new NovelDetailResponse(summary, chapters);
    }

    @Transactional
    public NovelSummaryResponse toggleLike(Long userId, Long novelId) {
        Novel novel = findNovel(novelId);
        if (novel.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "不能给自己的小说点赞");
        }
        if (novel.getStatus() == NovelStatus.DRAFT) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "小说不存在");
        }
        Optional<NovelLike> existing = likeRepository.findByNovelIdAndUserId(novelId, userId);
        if (existing.isPresent()) {
            likeRepository.delete(existing.get());
            novel.setLikeCount(Math.max(0, novel.getLikeCount() - 1));
        } else {
            NovelLike like = new NovelLike();
            like.setNovelId(novelId);
            like.setUserId(userId);
            likeRepository.save(like);
            novel.setLikeCount(novel.getLikeCount() + 1);
        }
        novelRepository.saveAndFlush(novel);
        return toSummary(novel, userId);
    }

    @Transactional
    public ChapterSummaryResponse createChapter(Long userId, Long novelId, CreateChapterRequest request) {
        Novel novel = requireOwnedNovel(userId, novelId);
        String content = normalizeContent(request.getContent());
        ChapterStatus status = request.getStatus() == null ? ChapterStatus.DRAFT : request.getStatus();
        validateChapterContent(status, content);
        int nextIndex = chapterRepository.findFirstByNovelIdOrderByChapterIndexDesc(novelId)
                .map(chapter -> chapter.getChapterIndex() + 1)
                .orElse(0);

        NovelChapter chapter = new NovelChapter();
        chapter.setNovelId(novelId);
        chapter.setTitle(request.getTitle().trim());
        chapter.setContent(content);
        chapter.setChapterIndex(nextIndex);
        chapter.setStatus(status);
        chapter.setWordCount(countWords(content));
        NovelChapter saved = chapterRepository.saveAndFlush(chapter);
        touchNovel(novel);
        return toChapterSummary(saved);
    }

    @Transactional
    public ChapterSummaryResponse updateChapter(Long userId, Long novelId, Long chapterId,
                                                UpdateChapterRequest request) {
        Novel novel = requireOwnedNovel(userId, novelId);
        NovelChapter chapter = requireChapter(novelId, chapterId);
        String content = normalizeContent(request.getContent());
        ChapterStatus status = request.getStatus() == null ? chapter.getStatus() : request.getStatus();
        validateChapterContent(status, content);
        chapter.setTitle(request.getTitle().trim());
        chapter.setContent(content);
        chapter.setStatus(status);
        chapter.setWordCount(countWords(content));
        NovelChapter saved = chapterRepository.saveAndFlush(chapter);
        touchNovel(novel);
        return toChapterSummary(saved);
    }

    @Transactional
    public void deleteChapter(Long userId, Long novelId, Long chapterId) {
        Novel novel = requireOwnedNovel(userId, novelId);
        NovelChapter chapter = requireChapter(novelId, chapterId);
        chapterRepository.delete(chapter);
        chapterRepository.flush();
        List<NovelChapter> remaining =
                chapterRepository.findByNovelIdOrderByChapterIndexAsc(novelId);
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setChapterIndex(i);
        }
        chapterRepository.saveAll(remaining);
        touchNovel(novel);
    }

    @Transactional(readOnly = true)
    public ChapterDetailResponse chapter(Long userId, Long novelId, Long chapterId) {
        Novel novel = findNovel(novelId);
        NovelChapter chapter = requireChapter(novelId, chapterId);
        boolean owner = novel.getUserId().equals(userId);
        if (!owner && (novel.getStatus() == NovelStatus.DRAFT
                || chapter.getStatus() != ChapterStatus.PUBLISHED)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "章节不存在");
        }
        return new ChapterDetailResponse(
                chapter.getId(),
                chapter.getNovelId(),
                chapter.getTitle(),
                chapter.getContent(),
                chapter.getChapterIndex(),
                chapter.getStatus(),
                chapter.getWordCount(),
                chapter.getCreatedAt(),
                chapter.getUpdatedAt()
        );
    }

    private NovelSummaryResponse toSummary(Novel novel, Long viewerId) {
        boolean owned = novel.getUserId().equals(viewerId);
        List<NovelChapter> allChapters =
                chapterRepository.findByNovelIdOrderByChapterIndexAsc(novel.getId());
        List<NovelChapter> visibleChapters = owned
                ? allChapters
                : allChapters.stream()
                        .filter(chapter -> chapter.getStatus() == ChapterStatus.PUBLISHED)
                        .toList();
        return buildSummary(novel, viewerId, visibleChapters);
    }

    private NovelSummaryResponse buildSummary(Novel novel, Long viewerId,
                                              List<NovelChapter> visibleChapters) {
        int chapterCount = visibleChapters.size();
        int publishedChapterCount = (int) visibleChapters.stream()
                .filter(chapter -> chapter.getStatus() == ChapterStatus.PUBLISHED)
                .count();
        long wordCount = visibleChapters.stream()
                .mapToLong(NovelChapter::getWordCount)
                .sum();
        long heat = novel.getViewCount()
                + novel.getLikeCount() * 10L
                + publishedChapterCount * 5L
                + wordCount / 100L;
        boolean owned = novel.getUserId().equals(viewerId);
        boolean likedByMe = viewerId != null
                && likeRepository.findByNovelIdAndUserId(novel.getId(), viewerId).isPresent();
        String authorName = userRepository.findById(novel.getUserId())
                .map(this::displayName)
                .orElse("未知作者");
        return new NovelSummaryResponse(
                novel.getId(),
                novel.getUserId(),
                authorName,
                novel.getTitle(),
                novel.getGenre(),
                novel.getSynopsis(),
                novel.getCoverColor(),
                novel.getStatus(),
                heat,
                novel.getViewCount(),
                novel.getLikeCount(),
                chapterCount,
                publishedChapterCount,
                wordCount,
                likedByMe,
                owned,
                novel.getCreatedAt(),
                novel.getUpdatedAt()
        );
    }

    private String displayName(User user) {
        String nickname = user.getNickname();
        return nickname != null && !nickname.isBlank() ? nickname : user.getUsername();
    }

    private ChapterSummaryResponse toChapterSummary(NovelChapter chapter) {
        return new ChapterSummaryResponse(
                chapter.getId(),
                chapter.getTitle(),
                chapter.getChapterIndex(),
                chapter.getStatus(),
                chapter.getWordCount(),
                chapter.getCreatedAt(),
                chapter.getUpdatedAt()
        );
    }

    private Novel findNovel(Long novelId) {
        return novelRepository.findById(novelId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "小说不存在"));
    }

    private Novel requireOwnedNovel(Long userId, Long novelId) {
        Novel novel = findNovel(novelId);
        if (!novel.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "只能管理自己的小说");
        }
        return novel;
    }

    private NovelChapter requireChapter(Long novelId, Long chapterId) {
        return chapterRepository.findByIdAndNovelId(chapterId, novelId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "章节不存在"));
    }

    private void touchNovel(Novel novel) {
        novel.touch();
        novelRepository.saveAndFlush(novel);
    }

    private void validateChapterContent(ChapterStatus status, String content) {
        if (status == ChapterStatus.PUBLISHED && content.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "章节正文不能为空");
        }
    }

    private String normalizeContent(String value) {
        return value == null ? "" : value.trim();
    }

    private int countWords(String content) {
        return content.replaceAll("[\\s\\u3000]+", "").length();
    }

    private String normalizeNullable(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String normalizeText(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim();
    }
}
