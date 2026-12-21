package com.example.backend.task;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * 任务的数据访问接口，实现由 Spring Data JPA 自动生成。
 */
public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByUserId(Long userId);

    Optional<Task> findByIdAndUserId(Long id, Long userId);
}
