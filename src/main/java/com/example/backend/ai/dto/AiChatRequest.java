package com.example.backend.ai.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiChatRequest(
        @NotBlank(message = "消息不能为空")
        @Size(max = 1000, message = "消息过长")
        String message,
        Long conversationId,
        @Size(max = 20, message = "历史消息过多")
        List<AiChatMessage> history
) {
}
