package com.example.backend.ai.mcp;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.annotation.PreDestroy;

/**
 * 最小 MCP stdio 客户端：启动配置的 MCP Server 子进程，完成 initialize、tools/list、tools/call。
 */
@Service
public class McpClientService {

    private static final Logger log = LoggerFactory.getLogger(McpClientService.class);

    private final boolean enabled;
    private final String command;
    private final String script;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final AtomicInteger requestIds = new AtomicInteger();
    private final Map<Integer, CompletableFuture<JsonNode>> pending = new ConcurrentHashMap<>();
    private final Object lifecycleLock = new Object();

    private Process process;
    private BufferedWriter writer;
    private volatile List<McpTool> tools = List.of();
    private volatile boolean initialized;
    private volatile boolean failed;

    public McpClientService(
            @Value("${bookhub.ai.mcp.enabled:${BOOKHUB_MCP_ENABLED:false}}") boolean enabled,
            @Value("${bookhub.ai.mcp.command:${BOOKHUB_MCP_COMMAND:node}}") String command,
            @Value("${bookhub.ai.mcp.script:${BOOKHUB_MCP_SCRIPT:mcp/bookhub-notes-mcp-server.mjs}}") String script) {
        this.enabled = enabled;
        this.command = command;
        this.script = script;
    }

    public List<McpTool> getTools() {
        if (!enabled || failed) {
            return List.of();
        }
        if (initialized) {
            return tools;
        }
        synchronized (lifecycleLock) {
            if (!initialized && !failed) {
                try {
                    initialize();
                } catch (RuntimeException | IOException ex) {
                    failed = true;
                    log.warn("MCP server unavailable: {}", ex.getMessage());
                    return List.of();
                }
            }
            return tools;
        }
    }

    public boolean isEnabled() {
        return enabled;
    }

    public String callTool(String name, JsonNode arguments) {
        if (!isEnabled() || failed) {
            throw new IllegalStateException("MCP Server 未启用");
        }
        getTools();
        JsonNode result = request("tools/call", Map.of(
                "name", name,
                "arguments", arguments == null ? Map.of() : arguments));
        if (result == null) {
            return "";
        }
        JsonNode content = result.path("content");
        StringBuilder text = new StringBuilder();
        if (content.isArray()) {
            for (JsonNode item : content) {
                if ("text".equals(item.path("type").asText())) {
                    if (!text.isEmpty()) {
                        text.append('\n');
                    }
                    text.append(item.path("text").asText(""));
                }
            }
        }
        if (text.isEmpty()) {
            text.append(result.toString());
        }
        return text.toString();
    }

    private void initialize() throws IOException {
        ProcessBuilder builder = new ProcessBuilder(command, script);
        builder.redirectError(ProcessBuilder.Redirect.INHERIT);
        process = builder.start();
        writer = new BufferedWriter(new OutputStreamWriter(process.getOutputStream(), StandardCharsets.UTF_8));
        BufferedReader reader = new BufferedReader(
                new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8));
        Thread readerThread = new Thread(() -> readLoop(reader), "mcp-stdio-reader");
        readerThread.setDaemon(true);
        readerThread.start();
        request("initialize", Map.of(
                "protocolVersion", "2024-11-05",
                "capabilities", Map.of(),
                "clientInfo", Map.of("name", "bookhub-backend", "version", "0.1.0")));
        writeMessage(Map.of(
                "jsonrpc", "2.0",
                "method", "notifications/initialized",
                "params", Map.of()));
        JsonNode result = request("tools/list", Map.of());
        List<McpTool> loaded = new ArrayList<>();
        if (result != null && result.path("tools").isArray()) {
            for (JsonNode tool : result.path("tools")) {
                loaded.add(new McpTool(
                        tool.path("name").asText(""),
                        tool.path("description").asText(""),
                        tool.path("inputSchema")));
            }
        }
        tools = List.copyOf(loaded);
        initialized = true;
        log.info("MCP server connected, tools={}", tools.size());
    }

    private JsonNode request(String method, Object params) {
        if (process == null || !process.isAlive() || writer == null) {
            throw new IllegalStateException("MCP Server 进程未运行");
        }
        int id = requestIds.incrementAndGet();
        CompletableFuture<JsonNode> future = new CompletableFuture<>();
        pending.put(id, future);
        try {
            writeMessage(Map.of(
                    "jsonrpc", "2.0",
                    "id", id,
                    "method", method,
                    "params", params == null ? Map.of() : params));
            JsonNode response = future.get(30, TimeUnit.SECONDS);
            if (response.has("error")) {
                throw new IllegalStateException(response.path("error").path("message").asText("MCP 调用失败"));
            }
            return response.path("result");
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("MCP 请求被中断", ex);
        } catch (java.util.concurrent.TimeoutException ex) {
            throw new IllegalStateException("MCP 请求超时");
        } catch (java.util.concurrent.ExecutionException ex) {
            throw new IllegalStateException("MCP 请求失败", ex.getCause());
        } finally {
            pending.remove(id);
        }
    }

    private synchronized void writeMessage(Object message) {
        try {
            writer.write(objectMapper.writeValueAsString(message));
            writer.newLine();
            writer.flush();
        } catch (IOException ex) {
            throw new IllegalStateException("无法写入 MCP 进程", ex);
        }
    }

    private void readLoop(BufferedReader reader) {
        try {
            String line;
            while ((line = reader.readLine()) != null) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) {
                    continue;
                }
                JsonNode message;
                try {
                    message = objectMapper.readTree(trimmed);
                } catch (IOException ex) {
                    log.warn("Ignored invalid MCP output: {}", trimmed);
                    continue;
                }
                if (message.has("id") && message.has("result") || message.has("id") && message.has("error")) {
                    int id = message.path("id").asInt();
                    CompletableFuture<JsonNode> future = pending.remove(id);
                    if (future != null) {
                        future.complete(message);
                    }
                }
            }
        } catch (IOException ex) {
            log.warn("MCP reader stopped: {}", ex.getMessage());
        } finally {
            pending.forEach((id, future) ->
                    future.completeExceptionally(new IllegalStateException("MCP Server 已退出")));
            pending.clear();
        }
    }

    @PreDestroy
    public void close() {
        if (process != null) {
            process.destroy();
        }
    }
}
