package com.example.backend.ai;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.ai.dto.AiChatMessage;
import com.example.backend.ai.dto.AiConversationDetailResponse;
import com.example.backend.ai.dto.AiConversationListResponse;
import com.example.backend.ai.dto.AiConversationSummaryResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

@Service
public class AiConversationService {

    private static final int TITLE_LENGTH = 30;
    private static final int PREVIEW_LENGTH = 90;

    private final AiConversationRepository conversationRepository;
    private final AiMessageRepository messageRepository;

    public AiConversationService(AiConversationRepository conversationRepository,
                                 AiMessageRepository messageRepository) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
    }

    @Transactional
    public Long openOrCreate(Long userId, Long conversationId, String firstMessage) {
        if (conversationId != null) {
            AiConversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "对话不存在"));
            return conversation.getId();
        }
        AiConversation conversation = new AiConversation();
        conversation.setUserId(userId);
        conversation.setTitle(truncate(firstMessage, TITLE_LENGTH, "新对话"));
        conversation = conversationRepository.saveAndFlush(conversation);
        return conversation.getId();
    }

    @Transactional
    public void appendMessage(Long conversationId, String role, String content) {
        AiConversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "对话不存在"));
        conversation.touch();
        conversationRepository.save(conversation);

        AiMessage message = new AiMessage();
        message.setConversationId(conversationId);
        message.setRole(role);
        message.setContent(content);
        messageRepository.save(message);
    }

    @Transactional(readOnly = true)
    public Long activeBookId(Long conversationId) {
        return conversationRepository.findById(conversationId)
                .map(AiConversation::getActiveBookId)
                .orElse(null);
    }

    @Transactional
    public void updateActiveBook(Long conversationId, Long bookId) {
        if (bookId == null) {
            return;
        }
        AiConversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "对话不存在"));
        if (!bookId.equals(conversation.getActiveBookId())) {
            conversation.setActiveBookId(bookId);
            conversationRepository.save(conversation);
        }
    }

    @Transactional(readOnly = true)
    public List<AiChatMessage> recentHistory(Long conversationId) {
        List<AiMessage> recent = new ArrayList<>(
                messageRepository.findTop20ByConversationIdOrderByCreatedAtDescIdDesc(conversationId));
        Collections.reverse(recent);
        return recent.stream()
                .map(message -> new AiChatMessage(message.getRole(), message.getContent()))
                .toList();
    }

    @Transactional(readOnly = true)
    public AiConversationListResponse list(Long userId) {
        List<AiConversationSummaryResponse> conversations = conversationRepository
                .findByUserIdOrderByUpdatedAtDesc(userId)
                .stream()
                .map(conversation -> new AiConversationSummaryResponse(
                        conversation.getId(),
                        conversation.getTitle(),
                        preview(conversation.getId()),
                        conversation.getUpdatedAt(),
                        messageRepository.countByConversationId(conversation.getId())
                ))
                .toList();
        return new AiConversationListResponse(conversations);
    }

    @Transactional(readOnly = true)
    public AiConversationDetailResponse detail(Long userId, Long conversationId) {
        AiConversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "对话不存在"));
        List<AiChatMessage> messages = messageRepository
                .findByConversationIdOrderByCreatedAtAscIdAsc(conversationId)
                .stream()
                .map(message -> new AiChatMessage(message.getRole(), message.getContent()))
                .toList();
        return new AiConversationDetailResponse(
                conversation.getId(),
                conversation.getTitle(),
                messages,
                conversation.getUpdatedAt()
        );
    }

    private String preview(Long conversationId) {
        return messageRepository.findFirstByConversationIdOrderByCreatedAtDescIdDesc(conversationId)
                .map(message -> truncate(message.getContent(), PREVIEW_LENGTH, "暂无内容"))
                .orElse("暂无内容");
    }

    private String truncate(String value, int maxLength, String fallback) {
        if (value == null) {
            return fallback;
        }
        String cleaned = value.replaceAll("\\s+", " ").trim();
        if (cleaned.isEmpty()) {
            return fallback;
        }
        return cleaned.length() <= maxLength ? cleaned : cleaned.substring(0, maxLength) + "…";
    }
}
