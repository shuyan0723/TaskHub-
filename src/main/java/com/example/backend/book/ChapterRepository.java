package com.example.backend.book;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ChapterRepository extends JpaRepository<Chapter, Long> {

    List<Chapter> findByBookIdOrderByChapterIndexAsc(Long bookId);

    Optional<Chapter> findByIdAndBookId(Long id, Long bookId);

    long countByBookId(Long bookId);
}
