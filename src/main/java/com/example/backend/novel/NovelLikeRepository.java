package com.example.backend.novel;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NovelLikeRepository extends JpaRepository<NovelLike, Long> {

    Optional<NovelLike> findByNovelIdAndUserId(Long novelId, Long userId);

    void deleteByNovelId(Long novelId);
}
