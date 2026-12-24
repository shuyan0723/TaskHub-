package com.example.backend.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.example.backend.novel.ChapterStatus;

public class UpdateChapterRequest {

    @NotBlank(message = "章节标题不能为空")
    @Size(max = 120, message = "章节标题不能超过 120 个字")
    private String title;

    @Size(max = 100000, message = "章节正文不能超过 100000 个字")
    private String content;

    private ChapterStatus status;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public ChapterStatus getStatus() {
        return status;
    }

    public void setStatus(ChapterStatus status) {
        this.status = status;
    }
}
