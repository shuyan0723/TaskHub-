package com.example.backend.booktest.dto;

import jakarta.validation.constraints.NotBlank;

public class BookTestRequest {

    @NotBlank(message = "书页答案不能为空")
    private String bookPageKey;

    @NotBlank(message = "性格答案不能为空")
    private String personalityKey;

    @NotBlank(message = "阅读偏好答案不能为空")
    private String readingPreferenceKey;

    @NotBlank(message = "名人答案不能为空")
    private String personaKey;

    @NotBlank(message = "欣赏点答案不能为空")
    private String traitKey;

    public String getBookPageKey() {
        return bookPageKey;
    }

    public void setBookPageKey(String bookPageKey) {
        this.bookPageKey = bookPageKey;
    }

    public String getPersonalityKey() {
        return personalityKey;
    }

    public void setPersonalityKey(String personalityKey) {
        this.personalityKey = personalityKey;
    }

    public String getReadingPreferenceKey() {
        return readingPreferenceKey;
    }

    public void setReadingPreferenceKey(String readingPreferenceKey) {
        this.readingPreferenceKey = readingPreferenceKey;
    }

    public String getPersonaKey() {
        return personaKey;
    }

    public void setPersonaKey(String personaKey) {
        this.personaKey = personaKey;
    }

    public String getTraitKey() {
        return traitKey;
    }

    public void setTraitKey(String traitKey) {
        this.traitKey = traitKey;
    }
}
