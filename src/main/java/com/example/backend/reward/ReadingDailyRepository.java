package com.example.backend.reward;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReadingDailyRepository extends JpaRepository<ReadingDaily, Long> {

    Optional<ReadingDaily> findByUserIdAndReadingDate(Long userId, LocalDate readingDate);
}
