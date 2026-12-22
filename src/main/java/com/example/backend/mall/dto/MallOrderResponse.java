package com.example.backend.mall.dto;

import java.time.Instant;

public record MallOrderResponse(
        Long id,
        Long productId,
        String productName,
        String productIcon,
        String productColor,
        String category,
        int priceCents,
        long coinsUsed,
        int cashPaidCents,
        String status,
        Instant createdAt
) {
}
