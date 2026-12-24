package com.example.backend.novel;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NovelChapterRepository extends JpaRepository<NovelChapter, Long> {

    List<NovelChapter> findByNovelIdOrderByChapterIndexAsc(Long novelId);

    Optional<NovelChapter> findByIdAndNovelId(Long id, Long novelId);

    Optional<NovelChapter> findFirstByNovelIdOrderByChapterIndexDesc(Long novelId);

    void deleteByNovelId(Long novelId);
}
