package com.example.backend.shelf.dto;

import com.example.backend.shelf.ShelfStatus;

public class UpdateShelfRequest {

    private ShelfStatus status;

    public ShelfStatus getStatus() {
        return status;
    }

    public void setStatus(ShelfStatus status) {
        this.status = status;
    }
}
