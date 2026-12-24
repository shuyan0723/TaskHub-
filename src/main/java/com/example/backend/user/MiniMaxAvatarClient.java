package com.example.backend.user;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Base64;
import java.util.LinkedHashMap;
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

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.fasterxml.jackson.databind.JsonNode;

/**
 * MiniMax 图片生成客户端。API Key 只从环境变量读取，不写入代码或日志。
 *
 * 默认使用国内站点 https://api.minimax.chat/v1，可通过 MINIMAX_API_BASE_URL 覆盖。
 */
@Component
public class MiniMaxAvatarClient implements AvatarImageClient {

    private static final Logger log = LoggerFactory.getLogger(MiniMaxAvatarClient.class);
    private static final String GENERATION_PATH = "/image_generation";
    private static final String FAILED_MESSAGE = "AI 头像生成失败，请稍后重试";

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public MiniMaxAvatarClient(
            @Value("${MINIMAX_API_BASE_URL:https://api.minimax.chat/v1}") String baseUrl,
            @Value("${MINIMAX_AVATAR_API_KEY:}") String avatarApiKey,
            @Value("${MINIMAX_API_KEY:}") String legacyApiKey,
            @Value("${MINIMAX_IMAGE_MODEL:image-01}") String model,
            @Value("${MINIMAX_API_PROXY:}") String proxy,
            @Value("${MINIMAX_API_TIMEOUT_SECONDS:90}") int timeoutSeconds) {
        String normalizedBaseUrl = baseUrl.endsWith("/")
                ? baseUrl.substring(0, baseUrl.length() - 1)
                : baseUrl;
        this.apiKey = resolveApiKey(avatarApiKey, legacyApiKey);
        this.model = model;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        if (proxy != null && !proxy.isBlank()) {
            URI proxyUri = URI.create(proxy.trim());
            if (proxyUri.getHost() != null && proxyUri.getPort() > 0) {
                factory.setProxy(new Proxy(Proxy.Type.HTTP,
                        new InetSocketAddress(proxyUri.getHost(), proxyUri.getPort())));
                log.info("MiniMax image client configured with proxy {}:{}",
                        proxyUri.getHost(), proxyUri.getPort());
            }
        }
        log.info("MiniMax image client configured baseUrl={}", normalizedBaseUrl);

        RestClient.Builder builder = RestClient.builder()
                .baseUrl(normalizedBaseUrl)
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (!this.apiKey.isEmpty()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + this.apiKey);
        }
        this.restClient = builder.build();
    }

    /**
     * 优先读取环境变量 / 启动参数；本地开发时如果没有设置，再尝试读取项目根目录的 .env.local。
     * 优先使用 MINIMAX_AVATAR_API_KEY，兼容旧变量名 MINIMAX_API_KEY；密钥内容不会写入日志。
     */
    private static String resolveApiKey(String avatarApiKey, String legacyApiKey) {
        String configuredKey = firstNonBlank(avatarApiKey, legacyApiKey);
        if (!configuredKey.isEmpty()) {
            return configuredKey;
        }
        Path envFile = Path.of(".env.local");
        if (!Files.isRegularFile(envFile)) {
            return "";
        }
        try {
            String avatarFileValue = "";
            String legacyFileValue = "";
            for (String line : Files.readAllLines(envFile, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (trimmed.startsWith("MINIMAX_AVATAR_API_KEY=")) {
                    avatarFileValue = stripQuotes(
                            trimmed.substring("MINIMAX_AVATAR_API_KEY=".length()));
                } else if (trimmed.startsWith("MINIMAX_API_KEY=")) {
                    legacyFileValue = stripQuotes(trimmed.substring("MINIMAX_API_KEY=".length()));
                }
            }
            String fileValue = firstNonBlank(avatarFileValue, legacyFileValue);
            if (!fileValue.isEmpty()) {
                log.info("MiniMax image client loaded API key from .env.local");
            }
            return fileValue;
        } catch (IOException ex) {
            log.warn("Failed to read MiniMax API key from .env.local: {}", ex.getMessage());
        }
        return "";
    }

    private static String firstNonBlank(String first, String second) {
        if (first != null && !first.isBlank()) {
            return first.trim();
        }
        if (second != null && !second.isBlank()) {
            return second.trim();
        }
        return "";
    }

    private static String stripQuotes(String rawValue) {
        String value = rawValue.trim();
        if (value.length() >= 2
                && ((value.startsWith("\"") && value.endsWith("\""))
                || (value.startsWith("'") && value.endsWith("'")))) {
            return value.substring(1, value.length() - 1).trim();
        }
        return value;
    }

    @Override
    public byte[] generate(String prompt) {
        if (apiKey.isEmpty()) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "AI 头像服务暂未配置");
        }
        if (prompt == null || prompt.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "头像描述不能为空");
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("prompt", prompt);
        payload.put("aspect_ratio", "1:1");
        payload.put("response_format", "base64");
        payload.put("n", 1);

        try {
            JsonNode response = restClient.post()
                    .uri(GENERATION_PATH)
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) {
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
            }
            int statusCode = response.path("base_resp").path("status_code").asInt(0);
            if (statusCode != 0) {
                log.warn("MiniMax image generation failed with status_code={} status_msg={}",
                        statusCode, response.path("base_resp").path("status_msg").asText(""));
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
            }
            JsonNode images = response.path("data").path("image_base64");
            String encoded = images.isArray() && !images.isEmpty() ? images.get(0).asText("") : "";
            if (encoded.isBlank()) {
                log.warn("MiniMax image generation returned no image");
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
            }
            int commaIndex = encoded.indexOf(',');
            if (encoded.startsWith("data:") && commaIndex > 0) {
                encoded = encoded.substring(commaIndex + 1);
            }
            return Base64.getDecoder().decode(encoded);
        } catch (BusinessException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("MiniMax image request failed with status {}", ex.getStatusCode().value());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
        } catch (ResourceAccessException ex) {
            log.warn("MiniMax image request could not connect: {}", ex.getMessage());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
        } catch (IllegalArgumentException ex) {
            log.warn("MiniMax image response could not be decoded");
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
        } catch (RuntimeException ex) {
            log.warn("MiniMax image request failed: {}", ex.getMessage());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, FAILED_MESSAGE);
        }
    }
}
