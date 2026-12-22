package com.example.backend.ai;

import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.URI;
import java.time.Duration;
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

import com.example.backend.ai.dto.AiChatMessage;
import com.fasterxml.jackson.databind.JsonNode;

/**
 * OpenAI 兼容的聊天接口客户端，默认对接内部 AI 网关。
 * API Key 只通过环境变量读取，不写入代码或日志。
 */
@Component
public class DeepSeekAiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(DeepSeekAiClient.class);

    private final RestClient restClient;
    private final String apiKey;

    public DeepSeekAiClient(
            @Value("${bookhub.ai.base-url:https://llm.ipinyou.com/v1}") String baseUrl,
            @Value("${bookhub.ai.api-key:}") String apiKey,
            @Value("${bookhub.ai.model:deepseek-flash}") String model,
            @Value("${bookhub.ai.proxy:}") String proxy,
            @Value("${bookhub.ai.timeout-seconds:60}") int timeoutSeconds) {
        this.apiKey = apiKey;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        if (proxy != null && !proxy.isBlank()) {
            URI proxyUri = URI.create(proxy.trim());
            if (proxyUri.getHost() != null && proxyUri.getPort() > 0) {
                factory.setProxy(new Proxy(
                        Proxy.Type.HTTP,
                        new InetSocketAddress(proxyUri.getHost(), proxyUri.getPort())
                ));
                log.info("AI client configured with proxy {}", proxyUri.getHost() + ":" + proxyUri.getPort());
            }
        }
        log.info("AI client configured baseUrl={}", baseUrl);
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (apiKey != null && !apiKey.isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
        }
        this.restClient = builder.build();
        this.model = model;
    }

    private final String model;

    @Override
    public String chat(List<AiChatMessage> messages) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new AiClientException("AI 服务未配置");
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("temperature", 0.6);
        payload.put("max_tokens", 900);
        payload.put("stream", false);

        try {
            JsonNode response = restClient.post()
                    .uri("/chat/completions")
                    .body(payload)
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
}
