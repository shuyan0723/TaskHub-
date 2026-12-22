package com.example.backend.ai;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.example.backend.ai.dto.AiChatRequest;
import com.example.backend.ai.dto.AiChatResponse;
import com.example.backend.ai.dto.AiConversationDetailResponse;
import com.example.backend.ai.dto.AiConversationListResponse;
import com.example.backend.ai.dto.AiSuggestionsResponse;
import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/ai")
@Tag(name = "AI 助手", description = "阅读助手对话与推荐提问")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @Operation(summary = "获取推荐提问")
    @GetMapping("/suggestions")
    public ApiResponse<AiSuggestionsResponse> suggestions(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(aiService.suggestions(requireUser(loginUser)));
    }

    @Operation(summary = "获取 AI 历史对话列表")
    @GetMapping("/conversations")
    public ApiResponse<AiConversationListResponse> conversations(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(aiService.conversations(requireUser(loginUser)));
    }

    @Operation(summary = "获取某个 AI 历史对话的消息")
    @GetMapping("/conversations/{id}")
    public ApiResponse<AiConversationDetailResponse> conversation(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id) {
        return ApiResponse.ok(aiService.conversation(requireUser(loginUser), id));
    }

    @Operation(summary = "和阅读助手对话")
    @PostMapping("/chat")
    public ApiResponse<AiChatResponse> chat(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody AiChatRequest request) {
        return ApiResponse.ok(aiService.chat(requireUser(loginUser), request));
    }

    @Operation(summary = "流式对话，SSE 返回 delta 和 done 事件")
    @PostMapping(value = "/chat/stream", produces = "text/event-stream;charset=UTF-8")
    public SseEmitter chatStream(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody AiChatRequest request) {
        return aiService.streamChat(requireUser(loginUser), request);
    }

    private Long requireUser(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
