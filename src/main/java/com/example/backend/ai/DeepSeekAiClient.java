package com.example.backend.ai;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.ProxySelector;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.example.backend.ai.dto.AiChatMessage;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * OpenAI 兼容的聊天接口客户端，默认对接内部 AI 网关。
 * API Key 只通过环境变量读取，不写入代码或日志。
 * 普通对话走 RestClient，流式对话走 JDK HttpClient 并解析上游 SSE。
 */
@Component
public class DeepSeekAiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(DeepSeekAiClient.class);
    private static final int MAX_TOKENS = 900;

    private final RestClient restClient;
    private final HttpClient streamingClient;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final String baseUrl;
    private final String apiKey;
    private final String model;
    private final int timeoutSeconds;

    public DeepSeekAiClient(
            @Value("${bookhub.ai.base-url:https://llm.ipinyou.com/v1}") String baseUrl,
            @Value("${bookhub.ai.api-key:}") String apiKey,
            @Value("${bookhub.ai.model:deepseek-flash}") String model,
            @Value("${bookhub.ai.proxy:}") String proxy,
            @Value("${bookhub.ai.timeout-seconds:60}") int timeoutSeconds) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.apiKey = resolveApiKey(apiKey);
        this.model = model;
        this.timeoutSeconds = timeoutSeconds;

        InetSocketAddress proxyAddress = null;
        if (proxy != null && !proxy.isBlank()) {
            URI proxyUri = URI.create(proxy.trim());
            if (proxyUri.getHost() != null && proxyUri.getPort() > 0) {
                proxyAddress = new InetSocketAddress(proxyUri.getHost(), proxyUri.getPort());
                log.info("AI client configured with proxy {}:{}", proxyUri.getHost(), proxyUri.getPort());
            }
        }

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        if (proxyAddress != null) {
            factory.setProxy(new Proxy(Proxy.Type.HTTP, proxyAddress));
        }
        log.info("AI client configured baseUrl={}", this.baseUrl);
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(this.baseUrl)
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (apiKey != null && !apiKey.isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
        }
        this.restClient = builder.build();

        HttpClient.Builder streamingBuilder = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10));
        if (proxyAddress != null) {
            streamingBuilder.proxy(ProxySelector.of(proxyAddress));
        }
        this.streamingClient = streamingBuilder.build();
    }

    private static String resolveApiKey(String configuredApiKey) {
        String preferred = System.getenv("BOOKHUB_AI_API_KEY");
        if (preferred != null && !preferred.isBlank()) {
            return preferred.trim();
        }
        if (configuredApiKey != null && !configuredApiKey.isBlank()) {
            return configuredApiKey.trim();
        }
        String legacy = System.getenv("DEEPSEEKFLASH_API_KEY");
        return legacy == null ? "" : legacy.trim();
    }

    @Override
    public String chat(List<AiChatMessage> messages) {
        ensureConfigured();
        try {
            JsonNode response = restClient.post()
                    .uri("/chat/completions")
                    .body(payload(messages, false))
                    .retrieve()
                    .body(JsonNode.class);
            String content = response == null
                    ? ""
                    : response.path("choices").path(0).path("message").path("content").asText("");
            content = content.trim();
            if (content.isEmpty()) {
                throw new AiClientException("AI 暂时没有返回内容");
            }
            return content;
        } catch (AiClientException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("AI request failed with status {}", ex.getStatusCode().value());
            throw new AiClientException("AI 服务暂时不可用", ex);
        } catch (ResourceAccessException ex) {
            log.warn("AI request could not connect: {}", ex.getMessage());
            throw new AiClientException("AI 服务连接失败", ex);
        } catch (RuntimeException ex) {
            log.warn("AI request failed: {}", ex.getMessage());
            throw new AiClientException("AI 服务暂时不可用", ex);
        }
    }

    @Override
    public String streamChat(List<AiChatMessage> messages, Consumer<String> onDelta) {
        ensureConfigured();
        HttpRequest request;
        try {
            String body = objectMapper.writeValueAsString(payload(messages, true));
            request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/chat/completions"))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "text/event-stream")
                    .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                    .build();
        } catch (IOException ex) {
            throw new AiClientException("AI 请求构造失败", ex);
        }

        HttpResponse<InputStream> response;
        try {
            response = streamingClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AiClientException("AI 服务连接失败", ex);
        } catch (IOException ex) {
            log.warn("AI stream request could not connect: {}", ex.getMessage());
            throw new AiClientException("AI 服务连接失败", ex);
        }

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            closeQuietly(response.body());
            log.warn("AI stream request failed with status {}", response.statusCode());
            throw new AiClientException("AI 服务暂时不可用");
        }

        StringBuilder full = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(response.body(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty() || line.startsWith(":")) {
                    continue;
                }
                if (!line.startsWith("data:")) {
                    continue;
                }
                String data = line.substring(5).trim();
                if ("[DONE]".equals(data)) {
                    break;
                }
                JsonNode chunk = objectMapper.readTree(data);
                if (chunk.hasNonNull("error")) {
                    throw new AiClientException("AI 服务暂时不可用");
                }
                String delta = chunk.path("choices").path(0).path("delta").path("content").asText("");
                if (!delta.isEmpty()) {
                    full.append(delta);
                    onDelta.accept(delta);
                }
            }
        } catch (AiClientException ex) {
            throw ex;
        } catch (IOException ex) {
            log.warn("AI stream interrupted: {}", ex.getMessage());
            throw new AiClientException("AI 服务连接中断", ex);
        }

        if (full.length() == 0) {
            throw new AiClientException("AI 暂时没有返回内容");
        }
        return full.toString();
    }

    private Map<String, Object> payload(List<AiChatMessage> messages, boolean stream) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("temperature", 0.6);
        payload.put("max_tokens", MAX_TOKENS);
        payload.put("stream", stream);
        return payload;
    }

    private void ensureConfigured() {
        if (apiKey == null || apiKey.isBlank()) {
            throw new AiClientException("AI 服务未配置");
        }
    }

    private void closeQuietly(InputStream stream) {
        try {
            stream.close();
        } catch (IOException ignored) {
            // 关闭上游错误响应体失败不影响兜底。
        }
    }
}
