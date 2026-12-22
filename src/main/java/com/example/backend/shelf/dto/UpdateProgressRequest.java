package com.example.backend.shelf.dto;

import jakarta.validation.constraints.NotNull;

public class UpdateProgressRequest {

    @NotNull(message = "章节不能为空")
    private Long chapterId;

    public Long getChapterId() {
        return chapterId;
    }

    public void setChapterId(Long chapterId) {
        this.chapterId = chapterId;
    }
}
