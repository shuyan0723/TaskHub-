package com.example.backend.mall;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MallOrderRepository extends JpaRepository<MallOrder, Long> {

    List<MallOrder> findByUserIdOrderByCreatedAtDesc(Long userId);
}
