package com.example.backend.ai;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.example.backend.ai.dto.AiChatMessage;
import com.example.backend.ai.dto.AiChatRequest;
import com.example.backend.ai.dto.AiChatResponse;
import com.example.backend.ai.dto.AiBookReference;
import com.example.backend.ai.dto.AiConversationDetailResponse;
import com.example.backend.ai.dto.AiConversationListResponse;
import com.example.backend.ai.dto.AiSuggestionsResponse;
import com.example.backend.ai.rag.AiRagContext;
import com.example.backend.ai.rag.AiRagRetrievalService;
import com.example.backend.ai.mcp.McpToolAgentService;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);
    private static final int MAX_HISTORY_CONTENT = 2000;
    private static final long STREAM_TIMEOUT_MILLIS = 120_000L;
    private static final String GENERIC_FALLBACK = "可以从首页的「中文经典」或「为你推荐」里挑一本，想读短篇也可以去「短篇」分类看看。";
    private static final String PARTIAL_INTERRUPT_NOTICE =
            "\n\n（回答先到这里，想继续的话可以再问我。）";

    private final AiClient aiClient;
    private final AiContextService contextService;
    private final AiConversationService conversationService;
    private final AiRagRetrievalService ragRetrievalService;
    private final McpToolAgentService mcpToolAgentService;
    private final Executor aiStreamExecutor;

    public AiService(AiClient aiClient,
                     AiContextService contextService,
                     AiConversationService conversationService,
                     AiRagRetrievalService ragRetrievalService,
                     McpToolAgentService mcpToolAgentService,
                     @Qualifier("aiStreamExecutor") Executor aiStreamExecutor) {
        this.aiClient = aiClient;
        this.contextService = contextService;
        this.conversationService = conversationService;
        this.ragRetrievalService = ragRetrievalService;
        this.mcpToolAgentService = mcpToolAgentService;
        this.aiStreamExecutor = aiStreamExecutor;
    }

    public AiChatResponse chat(Long userId, AiChatRequest request) {
        String message = validateMessage(request);
        Long conversationId = conversationService.openOrCreate(
                userId, request.conversationId(), message);
        conversationService.appendMessage(conversationId, "user", message);
        List<AiChatMessage> history = conversationService.recentHistory(conversationId);
        AiRagContext ragContext = retrieveSafely(userId, conversationId, message, history);
        List<AiChatMessage> modelMessages = buildModelMessages(userId, history, ragContext);
        List<AiBookReference> books = bookReferences(ragContext.activeBookId());

        String reply;
        boolean fallback;
        try {
            reply = mcpToolAgentService.isAvailable()
                    ? mcpToolAgentService.chat(modelMessages)
                    : aiClient.chat(modelMessages);
            fallback = false;
        } catch (AiClientException ex) {
            reply = fallbackReply(userId, conversationId, message);
            fallback = true;
        }
        conversationService.appendMessage(conversationId, "assistant", reply);
        return new AiChatResponse(reply, fallback, conversationId, books);
    }

    public SseEmitter streamChat(Long userId, AiChatRequest request) {
        String message = validateMessage(request);
        Long conversationId = conversationService.openOrCreate(
                userId, request.conversationId(), message);
        conversationService.appendMessage(conversationId, "user", message);
        SseEmitter emitter = new SseEmitter(STREAM_TIMEOUT_MILLIS);
        aiStreamExecutor.execute(() -> streamInternal(userId, conversationId, message, emitter));
        return emitter;
    }

    private void streamInternal(Long userId, Long conversationId, String message, SseEmitter emitter) {
        StringBuilder full = new StringBuilder();
        try {
            try {
                sendEvent(emitter, "start", Map.of("conversationId", conversationId));
            } catch (StreamClosedException ex) {
                return;
            }

            List<AiChatMessage> history;
            AiRagContext ragContext;
            List<AiChatMessage> modelMessages;
            try {
                history = conversationService.recentHistory(conversationId);
                ragContext = retrieveSafely(userId, conversationId, message, history);
                modelMessages = buildModelMessages(userId, history, ragContext);
            } catch (RuntimeException ex) {
                String fallback = fallbackReply(userId, conversationId, message);
                appendAssistant(conversationId, fallback);
                sendFallback(emitter, fallback, conversationId, List.of());
                return;
            }
            List<AiBookReference> books = bookReferences(ragContext.activeBookId());
            if (!ragContext.sources().isEmpty()) {
                try {
                    sendEvent(emitter, "sources", ragContext.sources());
                } catch (StreamClosedException ex) {
                    return;
                }
            }
            if (!books.isEmpty()) {
                try {
                    sendEvent(emitter, "books", books);
                } catch (StreamClosedException ex) {
                    return;
                }
            }

            if (mcpToolAgentService.isAvailable()) {
                try {
                    String reply = mcpToolAgentService.chat(modelMessages);
                    appendAssistant(conversationId, reply);
                    sendChunkedReply(emitter, reply, false, conversationId, books);
                } catch (StreamClosedException ex) {
                    return;
                } catch (RuntimeException ex) {
                    log.warn("MCP agent failed, using fallback: {}", ex.getMessage());
                    String fallback = fallbackReply(userId, conversationId, message);
                    appendAssistant(conversationId, fallback);
                    sendFallback(emitter, fallback, conversationId, books);
                }
                return;
            }

            try {
                String reply = aiClient.streamChat(modelMessages, delta -> {
                    full.append(delta);
                    sendEvent(emitter, "delta", Map.of("content", delta));
                });
                appendAssistant(conversationId, reply);
                sendEvent(emitter, "done", Map.of(
                        "reply", reply,
                        "fallback", false,
                        "conversationId", conversationId,
                        "books", books
                ));
            } catch (StreamClosedException ex) {
                return;
            } catch (AiClientException ex) {
                if (full.length() > 0) {
                    full.append(PARTIAL_INTERRUPT_NOTICE);
                    appendAssistant(conversationId, full.toString());
                    sendEvent(emitter, "delta", Map.of("content", PARTIAL_INTERRUPT_NOTICE));
                    sendEvent(emitter, "done", Map.of(
                            "reply", full.toString(),
                            "fallback", true,
                            "conversationId", conversationId,
                            "books", books
                    ));
                } else {
                    String fallback = fallbackReply(userId, conversationId, message);
                    appendAssistant(conversationId, fallback);
                    sendFallback(emitter, fallback, conversationId, books);
                }
            }
        } catch (StreamClosedException ex) {
            // 客户端主动断开，不需要再写入响应。
        } catch (RuntimeException ex) {
            try {
                appendAssistant(conversationId, GENERIC_FALLBACK);
                sendFallback(emitter, GENERIC_FALLBACK, conversationId, List.of());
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

    private AiRagContext retrieveSafely(Long userId,
                                        Long conversationId,
                                        String message,
                                        List<AiChatMessage> history) {
        try {
            Long activeBookId = conversationService.activeBookId(conversationId);
            return ragRetrievalService.retrieve(userId, conversationId, message, history, activeBookId);
        } catch (RuntimeException ex) {
            log.warn("AI RAG retrieval failed: {}", ex.getMessage());
            return AiRagContext.empty(AiRagContext.INDEX_UNAVAILABLE, null, null);
        }
    }

    private List<AiChatMessage> buildModelMessages(Long userId,
                                                   List<AiChatMessage> history,
                                                   AiRagContext ragContext) {
        List<AiChatMessage> modelMessages = new ArrayList<>();
        modelMessages.add(new AiChatMessage("system",
                contextService.buildSystemPrompt(userId, history, ragContext.promptText())));

        for (AiChatMessage historyMessage : history) {
            String content = historyMessage.content() == null ? "" : historyMessage.content().trim();
            if (content.isEmpty()) {
                continue;
            }
            if (content.length() > MAX_HISTORY_CONTENT) {
                content = content.substring(0, MAX_HISTORY_CONTENT);
            }
            modelMessages.add(new AiChatMessage(historyMessage.role(), content));
        }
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

    private String fallbackReply(Long userId, Long conversationId, String message) {
        try {
            return contextService.buildFallbackReply(
                    userId, message, conversationService.recentHistory(conversationId));
        } catch (RuntimeException ex) {
            return GENERIC_FALLBACK;
        }
    }

    private void appendAssistant(Long conversationId, String content) {
        try {
            conversationService.appendMessage(conversationId, "assistant", content);
        } catch (RuntimeException ignored) {
            // 保存失败不阻塞当前回答；对话列表仍会保留用户消息。
        }
    }

    private void sendFallback(SseEmitter emitter,
                              String reply,
                              Long conversationId,
                              List<AiBookReference> books) {
        sendChunkedReply(emitter, reply, true, conversationId, books);
    }

    private void sendChunkedReply(SseEmitter emitter,
                                  String reply,
                                  boolean fallback,
                                  Long conversationId,
                                  List<AiBookReference> books) {
        int chunkSize = 24;
        for (int start = 0; start < reply.length(); start += chunkSize) {
            String chunk = reply.substring(start, Math.min(start + chunkSize, reply.length()));
            sendEvent(emitter, "delta", Map.of("content", chunk));
        }
        sendEvent(emitter, "done", Map.of(
                "reply", reply,
                "fallback", fallback,
                "conversationId", conversationId,
                "books", books
        ));
    }

    private List<AiBookReference> bookReferences(Long bookId) {
        if (bookId == null) {
            return List.of();
        }
        AiBookReference book = contextService.bookReference(bookId);
        return book == null ? List.of() : List.of(book);
    }

    private void sendEvent(SseEmitter emitter, String name, Object data) {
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

    public AiConversationListResponse conversations(Long userId) {
        return conversationService.list(userId);
    }

    public AiConversationDetailResponse conversation(Long userId, Long conversationId) {
        return conversationService.detail(userId, conversationId);
    }

    private static final class StreamClosedException extends RuntimeException {
    }
}
