package com.example.backend.mall.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class CreateMallOrderRequest {

    @NotNull(message = "商品不能为空")
    private Long productId;

    @Min(value = 0, message = "金币抵扣数量不能小于 0")
    private Long coinsToUse;

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public Long getCoinsToUse() {
        return coinsToUse;
    }

    public void setCoinsToUse(Long coinsToUse) {
        this.coinsToUse = coinsToUse;
    }
}
