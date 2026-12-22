package com.example.backend.ai;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.backend.ai.dto.AiChatMessage;
import com.example.backend.ai.dto.AiChatRequest;
import com.example.backend.ai.dto.AiChatResponse;
import com.example.backend.ai.dto.AiSuggestionsResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

@Service
public class AiService {

    private static final int MAX_HISTORY_CONTENT = 2000;

    private final AiClient aiClient;
    private final AiContextService contextService;

    public AiService(AiClient aiClient, AiContextService contextService) {
        this.aiClient = aiClient;
        this.contextService = contextService;
    }

    public AiChatResponse chat(Long userId, AiChatRequest request) {
        String message = request.message() == null ? "" : request.message().trim();
        if (message.isEmpty()) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "消息不能为空");
        }
        if (message.length() > 1000) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "消息不能超过 1000 个字符");
        }

        List<AiChatMessage> modelMessages = new ArrayList<>();
        modelMessages.add(new AiChatMessage("system", contextService.buildSystemPrompt(userId)));

        List<AiChatMessage> history = request.history();
        if (history != null) {
            for (AiChatMessage item : history) {
                if (item == null || item.content() == null) {
                    continue;
                }
                String role = item.role();
                if (!"user".equals(role) && !"assistant".equals(role)) {
                    continue;
                }
                String content = item.content().trim();
                if (content.isEmpty()) {
                    continue;
                }
                if (content.length() > MAX_HISTORY_CONTENT) {
                    content = content.substring(0, MAX_HISTORY_CONTENT);
                }
                modelMessages.add(new AiChatMessage(role, content));
            }
        }
        modelMessages.add(new AiChatMessage("user", message));

        try {
            String reply = aiClient.chat(modelMessages);
            return new AiChatResponse(reply);
        } catch (AiClientException ex) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, ex.getMessage());
        }
    }

    public AiSuggestionsResponse suggestions(Long userId) {
        return contextService.suggestions(userId);
    }
}
