package com.example.backend.mall;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "mall_orders")
public class MallOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "product_name", nullable = false, length = 120)
    private String productName;

    @Column(name = "product_icon", nullable = false, length = 80)
    private String productIcon;

    @Column(name = "product_color", nullable = false, length = 20)
    private String productColor;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(name = "price_cents", nullable = false)
    private int priceCents;

    @Column(name = "coins_used", nullable = false)
    private long coinsUsed;

    @Column(name = "cash_paid_cents", nullable = false)
    private int cashPaidCents;

    @Column(nullable = false, length = 20)
    private String status = "PAID";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getProductIcon() {
        return productIcon;
    }

    public void setProductIcon(String productIcon) {
        this.productIcon = productIcon;
    }

    public String getProductColor() {
        return productColor;
    }

    public void setProductColor(String productColor) {
        this.productColor = productColor;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public int getPriceCents() {
        return priceCents;
    }

    public void setPriceCents(int priceCents) {
        this.priceCents = priceCents;
    }

    public long getCoinsUsed() {
        return coinsUsed;
    }

    public void setCoinsUsed(long coinsUsed) {
        this.coinsUsed = coinsUsed;
    }

    public int getCashPaidCents() {
        return cashPaidCents;
    }

    public void setCashPaidCents(int cashPaidCents) {
        this.cashPaidCents = cashPaidCents;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
