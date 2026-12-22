package com.example.backend.ai;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AiMessageRepository extends JpaRepository<AiMessage, Long> {

    List<AiMessage> findByConversationIdOrderByCreatedAtAscIdAsc(Long conversationId);

    List<AiMessage> findTop20ByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId);

    long countByConversationId(Long conversationId);

    Optional<AiMessage> findFirstByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId);
}
