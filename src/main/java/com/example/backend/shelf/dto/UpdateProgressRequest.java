package com.example.backend.shelf.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;

public class UpdateProgressRequest {

    @NotNull(message = "章节不能为空")
    private Long chapterId;

    @Min(value = 0, message = "页码不能小于 0")
    private Integer pageIndex;

    public Long getChapterId() {
        return chapterId;
    }

    public void setChapterId(Long chapterId) {
        this.chapterId = chapterId;
    }

    public Integer getPageIndex() {
        return pageIndex;
    }

    public void setPageIndex(Integer pageIndex) {
        this.pageIndex = pageIndex;
    }
}
