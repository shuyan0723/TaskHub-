package com.example.backend.mall;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MallProductRepository extends JpaRepository<MallProduct, Long> {

    List<MallProduct> findAllByOrderBySortOrderAscIdAsc();
}
