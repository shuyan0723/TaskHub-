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
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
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
 * OpenAI 兼容的聊天接口客户端。
 *
 * <p>主链路默认走公司 AI 网关；如果主链路调用失败，且项目根目录
 * .env.local 或进程环境中存在 MINIMAX_AI_API_KEY，则自动降级到
 * MiniMax 官方 OpenAI 兼容接口，避免整个 AI 助手退化为本地兜底。</p>
 *
 * <p>API Key 只从环境变量或本地 .env.local 读取，不写入代码或日志。</p>
 */
@Component
public class DeepSeekAiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(DeepSeekAiClient.class);
    private static final int MAX_TOKENS = 900;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final List<Provider> providers;
    private final int timeoutSeconds;

    public DeepSeekAiClient(
            @Value("${bookhub.ai.base-url:https://llm.ipinyou.com/v1}") String baseUrl,
            @Value("${bookhub.ai.api-key:}") String apiKey,
            @Value("${bookhub.ai.model:deepseek-flash}") String model,
            @Value("${bookhub.ai.proxy:}") String proxy,
            @Value("${bookhub.ai.timeout-seconds:60}") int timeoutSeconds,
            @Value("${bookhub.ai.fallback-base-url:https://api.minimaxi.com/v1}") String fallbackBaseUrl,
            @Value("${bookhub.ai.fallback-model:MiniMax-M3.1-Flash}") String fallbackModel,
            @Value("${bookhub.ai.fallback-api-key:}") String fallbackApiKey) {
        this.timeoutSeconds = timeoutSeconds;

        InetSocketAddress proxyAddress = resolveProxy(proxy);
        List<Provider> built = new ArrayList<>();

        String primaryKey = resolvePrimaryApiKey(apiKey);
        if (!primaryKey.isBlank()) {
            built.add(buildProvider(
                    "company",
                    baseUrl,
                    primaryKey,
                    model,
                    proxyAddress,
                    timeoutSeconds
            ));
        }

        String miniMaxKey = resolveFallbackApiKey(fallbackApiKey);
        if (!miniMaxKey.isBlank()) {
            built.add(buildProvider(
                    "minimax",
                    fallbackBaseUrl,
                    miniMaxKey,
                    fallbackModel,
                    proxyAddress,
                    timeoutSeconds
            ));
        }

        this.providers = List.copyOf(built);
        if (providers.isEmpty()) {
            log.warn("AI client has no configured provider");
        } else {
            log.info("AI client providers={}", providers.stream().map(Provider::name).toList());
        }
    }

    private static InetSocketAddress resolveProxy(String proxy) {
        if (proxy == null || proxy.isBlank()) {
            return null;
        }
        URI proxyUri = URI.create(proxy.trim());
        if (proxyUri.getHost() == null || proxyUri.getPort() <= 0) {
            return null;
        }
        InetSocketAddress address = new InetSocketAddress(proxyUri.getHost(), proxyUri.getPort());
        log.info("AI client configured with proxy {}:{}", proxyUri.getHost(), proxyUri.getPort());
        return address;
    }

    private static Provider buildProvider(
            String name,
            String baseUrl,
            String apiKey,
            String model,
            InetSocketAddress proxyAddress,
            int timeoutSeconds) {
        String normalized = normalizeBaseUrl(baseUrl);
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        if (proxyAddress != null) {
            factory.setProxy(new Proxy(Proxy.Type.HTTP, proxyAddress));
        }

        RestClient.Builder builder = RestClient.builder()
                .baseUrl(normalized)
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (!apiKey.isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
        }
        RestClient restClient = builder.build();

        HttpClient.Builder streamingBuilder = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10));
        if (proxyAddress != null) {
            streamingBuilder.proxy(ProxySelector.of(proxyAddress));
        }
        HttpClient streamingClient = streamingBuilder.build();

        log.info("AI provider configured name={} baseUrl={} model={}", name, normalized, model);
        return new Provider(name, normalized, apiKey, model, restClient, streamingClient);
    }

    private static String normalizeBaseUrl(String baseUrl) {
        if (baseUrl == null || baseUrl.isBlank()) {
            return "https://llm.ipinyou.com/v1";
        }
        return baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    private static String resolvePrimaryApiKey(String configuredApiKey) {
        String preferred = envOrLocal("BOOKHUB_AI_API_KEY");
        if (!preferred.isBlank()) {
            return preferred;
        }
        if (configuredApiKey != null && !configuredApiKey.isBlank()) {
            return configuredApiKey.trim();
        }
        return envOrLocal("DEEPSEEKFLASH_API_KEY");
    }

    private static String resolveFallbackApiKey(String configuredApiKey) {
        String key = envOrLocal("MINIMAX_AI_API_KEY");
        if (!key.isBlank()) {
            return key;
        }
        return configuredApiKey == null ? "" : configuredApiKey.trim();
    }

    private static String envOrLocal(String name) {
        String value = System.getenv(name);
        if (value != null && !value.isBlank()) {
            return value.trim();
        }
        return LocalEnv.get(name);
    }

    @Override
    public String chat(List<AiChatMessage> messages) {
        ensureConfigured();
        AiClientException last = null;
        for (Provider provider : providers) {
            try {
                return chatWith(provider, messages);
            } catch (AiClientException ex) {
                last = ex;
                log.warn("AI chat provider {} failed: {}", provider.name(), ex.getMessage());
            }
        }
        throw last == null ? new AiClientException("AI 服务未配置") : last;
    }

    private String chatWith(Provider provider, List<AiChatMessage> messages) {
        try {
            JsonNode response = provider.restClient().post()
                    .uri("/chat/completions")
                    .body(payload(messages, false, provider.model()))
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
        AiClientException last = null;
        for (Provider provider : providers) {
            AtomicBoolean produced = new AtomicBoolean(false);
            try {
                return streamWith(provider, messages, delta -> {
                    produced.set(true);
                    onDelta.accept(delta);
                });
            } catch (AiClientException ex) {
                last = ex;
                if (produced.get()) {
                    throw ex;
                }
                log.warn("AI stream provider {} failed before output: {}", provider.name(), ex.getMessage());
            }
        }
        throw last == null ? new AiClientException("AI 服务未配置") : last;
    }

    private String streamWith(Provider provider, List<AiChatMessage> messages, Consumer<String> onDelta) {
        HttpRequest request;
        try {
            String body = objectMapper.writeValueAsString(payload(messages, true, provider.model()));
            request = HttpRequest.newBuilder()
                    .uri(URI.create(provider.baseUrl() + "/chat/completions"))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Authorization", "Bearer " + provider.apiKey())
                    .header("Content-Type", "application/json")
                    .header("Accept", "text/event-stream")
                    .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                    .build();
        } catch (IOException ex) {
            throw new AiClientException("AI 请求构造失败", ex);
        }

        HttpResponse<InputStream> response;
        try {
            response = provider.streamingClient().send(request, HttpResponse.BodyHandlers.ofInputStream());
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

    private Map<String, Object> payload(List<AiChatMessage> messages, boolean stream, String model) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("temperature", 0.6);
        payload.put("max_tokens", MAX_TOKENS);
        payload.put("stream", stream);
        return payload;
    }

    private void ensureConfigured() {
        if (providers.isEmpty()) {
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

    private record Provider(
            String name,
            String baseUrl,
            String apiKey,
            String model,
            RestClient restClient,
            HttpClient streamingClient
    ) {
    }
}
