package com.example.backend.reward.dto;

import java.util.List;

public record RewardSummaryResponse(
        long coinBalance,
        long totalEarned,
        long todayReadingSeconds,
        long todayCoins,
        long dailyCoinLimit,
        long coinsPerMinute,
        long dailyReadingMinutes,
        long checkinReward,
        long coinsPerYuan,
        double estimatedCashYuan,
        boolean checkedInToday,
        List<CoinTransactionResponse> recentTransactions,
        List<RewardTaskResponse> tasks,
        List<CheckinDayResponse> checkinCalendar
) {
}
