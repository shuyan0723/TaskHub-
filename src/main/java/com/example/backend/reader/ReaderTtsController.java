package com.example.backend.reader;

import java.time.Duration;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * Page-level TTS for the web reader. The endpoint is authenticated by the
 * project's default JWT security rule and returns a small MP3 for the current
 * reading page. Results are cached on the server by voice and text content.
 */
@RestController
@RequestMapping("/api/reader")
@Tag(name = "阅读器", description = "阅读器按页语音")
public class ReaderTtsController {

    private static final MediaType AUDIO_MPEG = MediaType.parseMediaType("audio/mpeg");

    private final ReaderTtsService ttsService;

    public ReaderTtsController(ReaderTtsService ttsService) {
        this.ttsService = ttsService;
    }

    @Operation(summary = "生成当前阅读页的听书音频")
    @PostMapping(value = "/tts", produces = "audio/mpeg")
    public ResponseEntity<byte[]> tts(@RequestBody Map<String, String> request) {
        String text = request == null ? null : request.get("text");
        if (text == null || text.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "听书文本不能为空");
        }
        byte[] audio = ttsService.synthesize(text, request.get("language"));
        return ResponseEntity.ok()
                .contentType(AUDIO_MPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofHours(24)).cachePrivate())
                .body(audio);
    }
}
