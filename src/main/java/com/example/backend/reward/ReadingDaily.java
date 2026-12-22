package com.example.backend.reward;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "reading_daily")
public class ReadingDaily {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "reading_date", nullable = false)
    private LocalDate readingDate;

    @Column(name = "reading_seconds", nullable = false)
    private long readingSeconds;

    @Column(name = "coins_earned", nullable = false)
    private long coinsEarned;

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public LocalDate getReadingDate() {
        return readingDate;
    }

    public void setReadingDate(LocalDate readingDate) {
        this.readingDate = readingDate;
    }

    public long getReadingSeconds() {
        return readingSeconds;
    }

    public void setReadingSeconds(long readingSeconds) {
        this.readingSeconds = readingSeconds;
    }

    public long getCoinsEarned() {
        return coinsEarned;
    }

    public void setCoinsEarned(long coinsEarned) {
        this.coinsEarned = coinsEarned;
    }
}
