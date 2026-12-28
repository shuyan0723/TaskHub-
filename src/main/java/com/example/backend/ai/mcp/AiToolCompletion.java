package com.example.backend.ai.mcp;

import java.util.List;

public record AiToolCompletion(String content, List<ToolCall> toolCalls) {

    public record ToolCall(String id, String name, String arguments) {
    }
}
