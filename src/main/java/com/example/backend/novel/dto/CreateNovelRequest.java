package com.example.backend.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.example.backend.novel.NovelStatus;

public class CreateNovelRequest {

    @NotBlank(message = "书名不能为空")
    @Size(max = 120, message = "书名不能超过 120 个字")
    private String title;

    @Size(max = 30, message = "类型不能超过 30 个字")
    private String genre;

    @Size(max = 1000, message = "作品简介不能超过 1000 个字")
    private String synopsis;

    private NovelStatus status;

    @Size(max = 20, message = "封面配色不合法")
    private String coverColor;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getGenre() {
        return genre;
    }

    public void setGenre(String genre) {
        this.genre = genre;
    }

    public String getSynopsis() {
        return synopsis;
    }

    public void setSynopsis(String synopsis) {
        this.synopsis = synopsis;
    }

    public NovelStatus getStatus() {
        return status;
    }

    public void setStatus(NovelStatus status) {
        this.status = status;
    }

    public String getCoverColor() {
        return coverColor;
    }

    public void setCoverColor(String coverColor) {
        this.coverColor = coverColor;
    }
}
