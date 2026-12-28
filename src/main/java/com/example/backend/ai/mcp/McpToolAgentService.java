package com.example.backend.ai.mcp;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.example.backend.ai.AiClientException;
import com.example.backend.ai.dto.AiChatMessage;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class McpToolAgentService {

    private static final Logger log = LoggerFactory.getLogger(McpToolAgentService.class);
    private static final int MAX_TOOL_ROUNDS = 4;
    private static final int MAX_TOOL_RESULT_CHARS = 4000;

    private final McpClientService mcpClient;
    private final AiToolClient toolClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public McpToolAgentService(McpClientService mcpClient, AiToolClient toolClient) {
        this.mcpClient = mcpClient;
        this.toolClient = toolClient;
    }

    public boolean isAvailable() {
        return !mcpClient.getTools().isEmpty();
    }

    public String chat(List<AiChatMessage> baseMessages) {
        List<Map<String, Object>> toolDefinitions = new ArrayList<>();
        for (McpTool tool : mcpClient.getTools()) {
            Map<String, Object> function = new LinkedHashMap<>();
            function.put("name", tool.name());
            function.put("description", tool.description());
            function.put("parameters", objectMapper.convertValue(tool.inputSchema(), Map.class));
            toolDefinitions.add(Map.of("type", "function", "function", function));
        }
        List<Map<String, Object>> messages = new ArrayList<>();
        for (AiChatMessage message : baseMessages) {
            messages.add(Map.of(
                    "role", message.role(),
                    "content", message.content() == null ? "" : message.content()));
        }
        for (int round = 0; round < MAX_TOOL_ROUNDS; round++) {
            AiToolCompletion completion = toolClient.complete(messages, toolDefinitions);
            if (completion.toolCalls().isEmpty()) {
                String content = completion.content() == null ? "" : completion.content().trim();
                if (content.isEmpty()) {
                    throw new AiClientException("AI 暂时没有返回内容");
                }
                return content;
            }
            List<Map<String, Object>> toolCalls = new ArrayList<>();
            for (AiToolCompletion.ToolCall call : completion.toolCalls()) {
                Map<String, Object> function = new LinkedHashMap<>();
                function.put("name", call.name());
                function.put("arguments", call.arguments());
                toolCalls.add(Map.of(
                        "id", call.id(),
                        "type", "function",
                        "function", function));
            }
            Map<String, Object> assistant = new LinkedHashMap<>();
            assistant.put("role", "assistant");
            assistant.put("content", completion.content() == null ? "" : completion.content());
            assistant.put("tool_calls", toolCalls);
            messages.add(assistant);
            for (AiToolCompletion.ToolCall call : completion.toolCalls()) {
                String result;
                try {
                    JsonNode arguments = call.arguments() == null || call.arguments().isBlank()
                            ? objectMapper.createObjectNode()
                            : objectMapper.readTree(call.arguments());
                    result = mcpClient.callTool(call.name(), arguments);
                } catch (Exception ex) {
                    log.warn("MCP tool call failed: {}", ex.getMessage());
                    result = "工具调用失败：" + ex.getMessage();
                }
                if (result.length() > MAX_TOOL_RESULT_CHARS) {
                    result = result.substring(0, MAX_TOOL_RESULT_CHARS) + "…";
                }
                Map<String, Object> toolMessage = new LinkedHashMap<>();
                toolMessage.put("role", "tool");
                toolMessage.put("tool_call_id", call.id());
                toolMessage.put("content", result);
                messages.add(toolMessage);
            }
        }
        throw new AiClientException("工具调用轮次过多");
    }
}
