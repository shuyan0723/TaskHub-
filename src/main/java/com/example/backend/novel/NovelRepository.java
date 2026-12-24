package com.example.backend.novel;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NovelRepository extends JpaRepository<Novel, Long> {

    List<Novel> findByUserIdOrderByUpdatedAtDesc(Long userId);

    List<Novel> findByStatusNotOrderByUpdatedAtDesc(NovelStatus status);
}
