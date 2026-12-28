package com.example.backend.ai.mcp;

import java.net.InetSocketAddress;
import java.net.URI;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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

import com.example.backend.ai.AiClientException;
import com.fasterxml.jackson.databind.JsonNode;

@Component
public class DeepSeekToolClient implements AiToolClient {

    private static final Logger log = LoggerFactory.getLogger(DeepSeekToolClient.class);
    private final RestClient restClient;
    private final String model;

    public DeepSeekToolClient(
            @Value("${bookhub.ai.base-url:https://llm.ipinyou.com/v1}") String baseUrl,
            @Value("${bookhub.ai.api-key:}") String apiKey,
            @Value("${bookhub.ai.model:deepseek-flash}") String model,
            @Value("${bookhub.ai.proxy:}") String proxy,
            @Value("${bookhub.ai.timeout-seconds:60}") int timeoutSeconds) {
        this.model = model;
        String normalized = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        if (proxy != null && !proxy.isBlank()) {
            URI uri = URI.create(proxy.trim());
            if (uri.getHost() != null && uri.getPort() > 0) {
                factory.setProxy(new java.net.Proxy(
                        java.net.Proxy.Type.HTTP, new InetSocketAddress(uri.getHost(), uri.getPort())));
            }
        }
        String key = resolveApiKey(apiKey);
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(normalized)
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (!key.isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + key);
        }
        this.restClient = builder.build();
    }

    @Override
    public AiToolCompletion complete(List<Map<String, Object>> messages, List<Map<String, Object>> tools) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("tools", tools);
        payload.put("tool_choice", "auto");
        payload.put("temperature", 0.6);
        payload.put("max_tokens", 900);
        payload.put("stream", false);
        try {
            JsonNode response = restClient.post()
                    .uri("/chat/completions")
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode message = response == null
                    ? null : response.path("choices").path(0).path("message");
            if (message == null || message.isMissingNode()) {
                throw new AiClientException("AI 暂时没有返回内容");
            }
            String content = message.path("content").asText("");
            List<AiToolCompletion.ToolCall> calls = new ArrayList<>();
            if (message.path("tool_calls").isArray()) {
                for (JsonNode call : message.path("tool_calls")) {
                    calls.add(new AiToolCompletion.ToolCall(
                            call.path("id").asText(""),
                            call.path("function").path("name").asText(""),
                            call.path("function").path("arguments").asText("{}")));
                }
            }
            return new AiToolCompletion(content, calls);
        } catch (AiClientException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("AI tool request failed with status {}", ex.getStatusCode().value());
            throw new AiClientException("AI 服务暂时不可用", ex);
        } catch (ResourceAccessException ex) {
            log.warn("AI tool request could not connect: {}", ex.getMessage());
            throw new AiClientException("AI 服务连接失败", ex);
        } catch (RuntimeException ex) {
            log.warn("AI tool request failed: {}", ex.getMessage());
            throw new AiClientException("AI 服务暂时不可用", ex);
        }
    }

    private static String resolveApiKey(String configured) {
        String preferred = System.getenv("BOOKHUB_AI_API_KEY");
        if (preferred != null && !preferred.isBlank()) {
            return preferred.trim();
        }
        if (configured != null && !configured.isBlank()) {
            return configured.trim();
        }
        String legacy = System.getenv("DEEPSEEKFLASH_API_KEY");
        return legacy == null ? "" : legacy.trim();
    }
}
