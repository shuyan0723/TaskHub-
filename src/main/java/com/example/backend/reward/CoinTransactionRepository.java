package com.example.backend.reward;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CoinTransactionRepository extends JpaRepository<CoinTransaction, Long> {

    List<CoinTransaction> findTop10ByUserIdOrderByCreatedAtDesc(Long userId);

    List<CoinTransaction> findByUserIdAndTypeAndCreatedAtBetweenOrderByCreatedAtAsc(
            Long userId, String type, Instant start, Instant end);

    boolean existsByUserIdAndTypeAndCreatedAtBetween(
            Long userId, String type, Instant start, Instant end);
}
