package com.example.backend.reward.dto;

public record CheckinDayResponse(
        String date,
        String label,
        long reward,
        boolean checked,
        boolean today
) {
}
