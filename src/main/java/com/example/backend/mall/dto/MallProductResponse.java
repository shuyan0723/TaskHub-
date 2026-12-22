package com.example.backend.mall.dto;

public record MallProductResponse(
        Long id,
        String name,
        String description,
        String category,
        int priceCents,
        long maxCoins,
        String icon,
        String color
) {
}
