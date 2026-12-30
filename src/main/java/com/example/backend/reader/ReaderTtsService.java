package com.example.backend.reader;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * On-demand page TTS for web readers. Browser SpeechSynthesis needs locally
 * installed voices and is silent on many Windows Chrome profiles; this service
 * calls the same MiniMax media API used by the project and caches the MP3.
 */
@Service
public class ReaderTtsService {

    private static final Logger log = LoggerFactory.getLogger(ReaderTtsService.class);
    private static final String MODEL = "speech-02-hd";
    private static final String CHINESE_VOICE = "female-shaonv";
    private static final String ENGLISH_VOICE = "English_Graceful_Lady";
    private static final int MAX_TEXT_LENGTH = 3000;
    private static final int BITRATE = 128_000;
    private static final int SAMPLE_RATE = 32_000;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final Path cacheRoot;
    private final String apiKey;
    private final String endpoint;

    public ReaderTtsService(
            ObjectMapper objectMapper,
            @Value("${bookhub.storage.root:.local/storage}") String storageRoot,
            @Value("${MINIMAX_MEDIA_API_KEY:}") String mediaKey,
            @Value("${MINIMAX_AI_API_KEY:}") String aiKey,
            @Value("${MINIMAX_TTS_BASE_URL:https://api.minimaxi.com/v1/t2a_v2}") String endpoint) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .build();
        this.cacheRoot = Paths.get(storageRoot).toAbsolutePath().normalize()
                .resolve("audio").resolve("tts");
        this.apiKey = firstNonBlank(
                System.getenv("MINIMAX_MEDIA_API_KEY"),
                mediaKey,
                System.getenv("MINIMAX_AI_API_KEY"),
                aiKey,
                readLocalEnv("MINIMAX_MEDIA_API_KEY"),
                readLocalEnv("MINIMAX_AI_API_KEY"));
        this.endpoint = endpoint;
    }

    public byte[] synthesize(String rawText, String language) {
        String text = rawText == null ? "" : rawText.replace("\r\n", "\n").replace('\r', '\n').trim();
        if (text.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "听书文本不能为空");
        }
        if (text.length() > MAX_TEXT_LENGTH) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "听书文本过长，请缩小阅读页面");
        }
        if (apiKey.isBlank()) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "听书服务未配置语音密钥");
        }

        String voice = language != null && language.toLowerCase().startsWith("en")
                ? ENGLISH_VOICE
                : CHINESE_VOICE;
        Path cacheFile = cacheRoot.resolve(cacheKey(voice, text) + ".mp3");
        if (Files.isRegularFile(cacheFile)) {
            try {
                return Files.readAllBytes(cacheFile);
            } catch (IOException exception) {
                log.warn("Unable to read cached TTS audio {}: {}", cacheFile, exception.getMessage());
            }
        }

        byte[] audio = requestAudio(text, voice);
        try {
            Files.createDirectories(cacheRoot);
            Files.write(
                    cacheFile,
                    audio,
                    StandardOpenOption.CREATE,
                    StandardOpenOption.TRUNCATE_EXISTING);
        } catch (IOException exception) {
            log.warn("Unable to cache TTS audio {}: {}", cacheFile, exception.getMessage());
        }
        return audio;
    }

    private byte[] requestAudio(String text, String voice) {
        Map<String, Object> voiceSetting = new LinkedHashMap<>();
        voiceSetting.put("voice_id", voice);
        voiceSetting.put("speed", 1);
        voiceSetting.put("vol", 1);
        voiceSetting.put("pitch", 0);

        Map<String, Object> audioSetting = new LinkedHashMap<>();
        audioSetting.put("sample_rate", SAMPLE_RATE);
        audioSetting.put("bitrate", BITRATE);
        audioSetting.put("format", "mp3");
        audioSetting.put("channel", 1);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", MODEL);
        body.put("text", text);
        body.put("stream", false);
        body.put("voice_setting", voiceSetting);
        body.put("audio_setting", audioSetting);

        try {
            String payload = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(120))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) {
                log.warn("MiniMax TTS returned HTTP {} for voice {}", response.statusCode(), voice);
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, "语音生成服务暂时不可用");
            }
            JsonNode root = objectMapper.readTree(response.body());
            int providerCode = root.path("base_resp").path("status_code").asInt(0);
            if (providerCode != 0) {
                log.warn("MiniMax TTS provider status {}", providerCode);
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, "语音生成失败，请稍后再试");
            }
            String encoded = root.path("data").path("audio").asText("");
            if (encoded.isBlank()) {
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, "语音生成结果为空");
            }
            byte[] audio = decodeAudio(encoded);
            if (audio.length == 0) {
                throw new BusinessException(ErrorCode.INTERNAL_ERROR, "语音生成结果为空");
            }
            return audio;
        } catch (BusinessException exception) {
            throw exception;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "语音生成被中断");
        } catch (Exception exception) {
            log.warn("MiniMax TTS request failed: {}", exception.getMessage());
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "语音生成失败，请稍后再试");
        }
    }

    private static String cacheKey(String voice, String text) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(voice.getBytes(StandardCharsets.UTF_8));
            digest.update((byte) '\n');
            digest.update(text.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException exception) {
            return HexFormat.of().formatHex(ByteBuffer.allocate(16).putLong(System.nanoTime()).array());
        }
    }

    /**
     * MiniMax returns the non-streaming audio payload as a hex-encoded string.
     * Keep a Base64 fallback so the endpoint remains usable if the provider
     * changes its encoding.
     */
    static byte[] decodeAudio(String encoded) {
        String trimmed = encoded.trim();
        if (trimmed.length() > 0 && (trimmed.length() & 1) == 0 && isHex(trimmed)) {
            return HexFormat.of().parseHex(trimmed);
        }
        return Base64.getDecoder().decode(trimmed);
    }

    private static boolean isHex(String value) {
        for (int index = 0; index < value.length(); index++) {
            char character = value.charAt(index);
            boolean digit = character >= '0' && character <= '9';
            boolean lower = character >= 'a' && character <= 'f';
            boolean upper = character >= 'A' && character <= 'F';
            if (!digit && !lower && !upper) {
                return false;
            }
        }
        return true;
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return "";
    }

    private static String readLocalEnv(String name) {
        Path envFile = Path.of(".env.local");
        if (!Files.isRegularFile(envFile)) {
            return "";
        }
        try {
            for (String line : Files.readAllLines(envFile, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (trimmed.startsWith("\uFEFF")) {
                    trimmed = trimmed.substring(1);
                }
                if (trimmed.isEmpty() || trimmed.startsWith("#")) {
                    continue;
                }
                int equals = trimmed.indexOf('=');
                if (equals > 0 && name.equals(trimmed.substring(0, equals).trim())) {
                    String value = trimmed.substring(equals + 1).trim();
                    if (value.length() >= 2
                            && ((value.startsWith("\"") && value.endsWith("\""))
                            || (value.startsWith("'") && value.endsWith("'")))) {
                        value = value.substring(1, value.length() - 1);
                    }
                    return value;
                }
            }
        } catch (IOException ignored) {
            // Fall back to environment values.
        }
        return "";
    }
}
