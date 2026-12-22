package com.example.backend.shelf;

import java.util.Optional;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReadingProgressRepository extends JpaRepository<ReadingProgress, Long> {

    Optional<ReadingProgress> findByUserIdAndBookId(Long userId, Long bookId);

    List<ReadingProgress> findByUserIdOrderByUpdatedAtDesc(Long userId);
}
