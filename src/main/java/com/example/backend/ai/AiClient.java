package com.example.backend.ai;

import java.util.List;

import com.example.backend.ai.dto.AiChatMessage;

/**
 * AI 对话客户端。业务层只依赖这个接口，方便测试时替换成假的客户端。
 */
public interface AiClient {

    String chat(List<AiChatMessage> messages);
}
