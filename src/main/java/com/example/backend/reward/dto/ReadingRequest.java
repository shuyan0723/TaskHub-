package com.example.backend.reward.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public class ReadingRequest {

    @Min(value = 1, message = "阅读秒数必须大于 0")
    @Max(value = 600, message = "单次上报不能超过 600 秒")
    private int seconds;

    public int getSeconds() {
        return seconds;
    }

    public void setSeconds(int seconds) {
        this.seconds = seconds;
    }
}
