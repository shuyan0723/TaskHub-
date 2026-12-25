package com.example.backend.ai;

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

import com.fasterxml.jackson.databind.JsonNode;

/**
 * MiniMax embo-01 向量客户端。文档入库使用 type=db，用户问题使用 type=query。
 * API Key 只从环境变量读取，不写入日志。
 */
@Component
public class MiniMaxEmbeddingClient {

    private static final Logger log = LoggerFactory.getLogger(MiniMaxEmbeddingClient.class);
    private static final int DIMENSION = 1536;

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public MiniMaxEmbeddingClient(
            @Value("${MINIMAX_EMBEDDING_BASE_URL:https://api.minimaxi.com/v1}") String baseUrl,
            @Value("${MINIMAX_EMBEDDING_API_KEY:}") String apiKey,
            @Value("${MINIMAX_EMBEDDING_MODEL:embo-01}") String model,
            @Value("${MINIMAX_EMBEDDING_TIMEOUT_SECONDS:60}") int timeoutSeconds) {
        String resolvedApiKey = apiKey == null ? "" : apiKey.trim();
        if (resolvedApiKey.isEmpty()) {
            resolvedApiKey = LocalEnv.get("MINIMAX_EMBEDDING_API_KEY");
        }
        this.apiKey = resolvedApiKey;
        this.model = model;
        String normalized = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(normalized)
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (!this.apiKey.isEmpty()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + this.apiKey);
        }
        this.restClient = builder.build();
        log.info("Embedding client configured baseUrl={} model={}", normalized, model);
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty();
    }

    public String getModel() {
        return model;
    }

    public List<float[]> embed(List<String> texts, String type) {
        if (!isConfigured()) {
            throw new AiEmbeddingException("Embedding API Key 未配置");
        }
        if (texts == null || texts.isEmpty()) {
            return List.of();
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("texts", texts);
        payload.put("type", type);
        try {
            JsonNode response = restClient.post()
                    .uri("/embeddings")
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode baseResp = response == null ? null : response.path("base_resp");
            if (baseResp != null && baseResp.has("status_code") && baseResp.path("status_code").asInt() != 0) {
                throw new AiEmbeddingException("Embedding 服务返回错误");
            }
            JsonNode vectors = response == null ? null : response.path("vectors");
            if (vectors == null || !vectors.isArray() || vectors.size() != texts.size()) {
                throw new AiEmbeddingException("Embedding 服务返回数量异常");
            }
            List<float[]> result = new ArrayList<>(vectors.size());
            for (JsonNode vectorNode : vectors) {
                if (!vectorNode.isArray() || vectorNode.size() != DIMENSION) {
                    throw new AiEmbeddingException("Embedding 维度异常");
                }
                float[] vector = new float[DIMENSION];
                for (int index = 0; index < DIMENSION; index++) {
                    vector[index] = vectorNode.get(index).floatValue();
                }
                result.add(vector);
            }
            return result;
        } catch (AiEmbeddingException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("Embedding request failed with status {}", ex.getStatusCode().value());
            throw new AiEmbeddingException("Embedding 服务暂时不可用", ex);
        } catch (ResourceAccessException ex) {
            log.warn("Embedding request could not connect: {}", ex.getMessage());
            throw new AiEmbeddingException("Embedding 服务连接失败", ex);
        } catch (RuntimeException ex) {
            log.warn("Embedding request failed: {}", ex.getMessage());
            throw new AiEmbeddingException("Embedding 服务暂时不可用", ex);
        }
    }

    public float[] embedQuery(String text) {
        List<float[]> vectors = embed(List.of(text), "query");
        return vectors.get(0);
    }
}
