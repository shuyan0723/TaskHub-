package com.example.backend.reward.dto;

public record RewardTaskResponse(
        String code,
        String title,
        long requiredSeconds,
        long rewardCoins,
        boolean completed,
        boolean claimed
) {
}
