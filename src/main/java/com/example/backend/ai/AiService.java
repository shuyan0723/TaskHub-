package com.example.backend.ai;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.example.backend.ai.dto.AiChatMessage;
import com.example.backend.ai.dto.AiChatRequest;
import com.example.backend.ai.dto.AiChatResponse;
import com.example.backend.ai.dto.AiSuggestionsResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

@Service
public class AiService {

    private static final int MAX_HISTORY_CONTENT = 2000;
    private static final long STREAM_TIMEOUT_MILLIS = 120_000L;
    private static final String GENERIC_FALLBACK = "可以从首页的「中文经典」或「为你推荐」里挑一本，想读短篇也可以去「短篇」分类看看。";
    private static final String PARTIAL_INTERRUPT_NOTICE =
            "\n\n（回答先到这里，想继续的话可以再问我。）";

    private final AiClient aiClient;
    private final AiContextService contextService;
    private final Executor aiStreamExecutor;

    public AiService(AiClient aiClient,
                     AiContextService contextService,
                     @Qualifier("aiStreamExecutor") Executor aiStreamExecutor) {
        this.aiClient = aiClient;
        this.contextService = contextService;
        this.aiStreamExecutor = aiStreamExecutor;
    }

    public AiChatResponse chat(Long userId, AiChatRequest request) {
        String message = validateMessage(request);
        List<AiChatMessage> modelMessages = buildModelMessages(userId, request, message);
        try {
            return new AiChatResponse(aiClient.chat(modelMessages), false);
        } catch (AiClientException ex) {
            return new AiChatResponse(fallbackReply(userId, message), true);
        }
    }

    public SseEmitter streamChat(Long userId, AiChatRequest request) {
        String message = validateMessage(request);
        SseEmitter emitter = new SseEmitter(STREAM_TIMEOUT_MILLIS);
        aiStreamExecutor.execute(() -> streamInternal(userId, request, message, emitter));
        return emitter;
    }

    private void streamInternal(Long userId, AiChatRequest request, String message, SseEmitter emitter) {
        StringBuilder full = new StringBuilder();
        try {
            List<AiChatMessage> modelMessages;
            try {
                modelMessages = buildModelMessages(userId, request, message);
            } catch (RuntimeException ex) {
                sendFallback(emitter, fallbackReply(userId, message));
                return;
            }

            try {
                String reply = aiClient.streamChat(modelMessages, delta -> {
                    full.append(delta);
                    sendEvent(emitter, "delta", Map.of("content", delta));
                });
                sendEvent(emitter, "done", Map.of("reply", reply, "fallback", false));
            } catch (StreamClosedException ex) {
                return;
            } catch (AiClientException ex) {
                if (full.length() > 0) {
                    full.append(PARTIAL_INTERRUPT_NOTICE);
                    sendEvent(emitter, "delta", Map.of("content", PARTIAL_INTERRUPT_NOTICE));
                    sendEvent(emitter, "done", Map.of("reply", full.toString(), "fallback", true));
                } else {
                    sendFallback(emitter, fallbackReply(userId, message));
                }
            }
        } catch (StreamClosedException ex) {
            // 客户端主动断开，不需要再写入响应。
        } catch (RuntimeException ex) {
            try {
                sendFallback(emitter, GENERIC_FALLBACK);
            } catch (StreamClosedException ignored) {
                // 客户端已经断开。
            }
        } finally {
            try {
                emitter.complete();
            } catch (RuntimeException ignored) {
                // 响应已经结束或连接已断开。
            }
        }
    }

    private List<AiChatMessage> buildModelMessages(Long userId, AiChatRequest request, String message) {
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
        return modelMessages;
    }

    private String validateMessage(AiChatRequest request) {
        String message = request.message() == null ? "" : request.message().trim();
        if (message.isEmpty()) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "消息不能为空");
        }
        if (message.length() > 1000) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "消息不能超过 1000 个字符");
        }
        return message;
    }

    private String fallbackReply(Long userId, String message) {
        try {
            return contextService.buildFallbackReply(userId, message);
        } catch (RuntimeException ex) {
            return GENERIC_FALLBACK;
        }
    }

    private void sendFallback(SseEmitter emitter, String reply) {
        int chunkSize = 24;
        for (int start = 0; start < reply.length(); start += chunkSize) {
            String chunk = reply.substring(start, Math.min(start + chunkSize, reply.length()));
            sendEvent(emitter, "delta", Map.of("content", chunk));
        }
        sendEvent(emitter, "done", Map.of("reply", reply, "fallback", true));
    }

    private void sendEvent(SseEmitter emitter, String name, Map<String, Object> data) {
        try {
            emitter.send(SseEmitter.event()
                    .name(name)
                    .data(data, MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            throw new StreamClosedException();
        }
    }

    public AiSuggestionsResponse suggestions(Long userId) {
        return contextService.suggestions(userId);
    }

    private static final class StreamClosedException extends RuntimeException {
    }
}
