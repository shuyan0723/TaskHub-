package com.example.backend.reward;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "user_wallets")
public class UserWallet {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "coin_balance", nullable = false)
    private long coinBalance;

    @Column(name = "total_earned", nullable = false)
    private long totalEarned;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public long getCoinBalance() {
        return coinBalance;
    }

    public void setCoinBalance(long coinBalance) {
        this.coinBalance = coinBalance;
    }

    public long getTotalEarned() {
        return totalEarned;
    }

    public void setTotalEarned(long totalEarned) {
        this.totalEarned = totalEarned;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
