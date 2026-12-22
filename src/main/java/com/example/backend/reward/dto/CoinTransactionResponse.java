package com.example.backend.reward.dto;

import java.time.Instant;

import com.example.backend.reward.CoinTransaction;

public record CoinTransactionResponse(
        Long id,
        long amount,
        String type,
        String description,
        Instant createdAt
) {

    public static CoinTransactionResponse from(CoinTransaction transaction) {
        return new CoinTransactionResponse(
                transaction.getId(),
                transaction.getAmount(),
                transaction.getType(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }
}
