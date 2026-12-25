package com.example.backend.readingstats;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BookReadingStatRepository extends JpaRepository<BookReadingStat, Long> {

    Optional<BookReadingStat> findByUserIdAndBookId(Long userId, Long bookId);

    List<BookReadingStat> findByUserIdOrderByLastReadAtDesc(Long userId);
}
