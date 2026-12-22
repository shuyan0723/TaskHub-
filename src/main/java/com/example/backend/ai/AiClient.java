package com.example.backend.ai;

import java.util.List;
import java.util.function.Consumer;

import com.example.backend.ai.dto.AiChatMessage;

/**
 * AI 对话客户端。业务层只依赖这个接口，方便测试时替换成假的客户端。
 */
public interface AiClient {

    String chat(List<AiChatMessage> messages);

    /**
     * 流式对话：每收到一段新内容就回调 onDelta，并在结束后返回完整回答。
     */
    String streamChat(List<AiChatMessage> messages, Consumer<String> onDelta);
}
