package com.example.backend.shelf;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ShelfItemRepository extends JpaRepository<ShelfItem, Long> {

    List<ShelfItem> findByUserIdOrderByUpdatedAtDesc(Long userId);

    List<ShelfItem> findByUserIdAndStatusOrderByUpdatedAtDesc(Long userId, ShelfStatus status);

    Optional<ShelfItem> findByUserIdAndBookId(Long userId, Long bookId);
}
