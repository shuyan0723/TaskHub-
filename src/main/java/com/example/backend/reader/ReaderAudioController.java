package com.example.backend.reader;

import java.io.RandomAccessFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/files/audio")
@Tag(name = "文件", description = "听书音频文件")
public class ReaderAudioController {

    private static final MediaType AUDIO_MPEG = MediaType.parseMediaType("audio/mpeg");
    private static final String AUDIO_FILENAME = "chapter-\\d{4}\\.mp3";

    private final Path audioRoot;

    public ReaderAudioController(
            @Value("${bookhub.storage.root:.local/storage}") String storageRoot) {
        this.audioRoot = Paths.get(storageRoot).toAbsolutePath().normalize().resolve("audio");
    }

    @Operation(summary = "读取章节听书音频，支持断点播放")
    @GetMapping("/{bookId}/{filename}")
    public ResponseEntity<StreamingResponseBody> audio(
            @PathVariable long bookId,
            @PathVariable String filename,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader) {
        if (bookId <= 0 || filename == null || !filename.matches(AUDIO_FILENAME)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "音频不存在");
        }
        Path file = audioRoot.resolve(Long.toString(bookId)).resolve(filename).normalize();
        if (!file.startsWith(audioRoot) || !Files.isRegularFile(file)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "音频不存在");
        }

        long length;
        try {
            length = Files.size(file);
        } catch (java.io.IOException exception) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "读取音频失败");
        }

        long start = 0;
        long end = length - 1;
        HttpStatus status = HttpStatus.OK;
        if (rangeHeader != null && !rangeHeader.isBlank()) {
            List<HttpRange> ranges;
            try {
                ranges = HttpRange.parseRanges(rangeHeader);
            } catch (IllegalArgumentException exception) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "无效的音频范围");
            }
            if (ranges.size() != 1) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "仅支持单段音频范围");
            }
            HttpRange range = ranges.get(0);
            start = range.getRangeStart(length);
            end = range.getRangeEnd(length);
            if (start < 0 || start >= length || end < start) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "无效的音频范围");
            }
            status = HttpStatus.PARTIAL_CONTENT;
        }

        long offset = start;
        long count = end - start + 1;
        StreamingResponseBody body = outputStream -> {
            try (RandomAccessFile audioFile = new RandomAccessFile(file.toFile(), "r")) {
                audioFile.seek(offset);
                byte[] buffer = new byte[64 * 1024];
                long remaining = count;
                while (remaining > 0) {
                    int read = audioFile.read(buffer, 0, (int) Math.min(buffer.length, remaining));
                    if (read < 0) {
                        break;
                    }
                    outputStream.write(buffer, 0, read);
                    remaining -= read;
                }
            }
        };

        var response = ResponseEntity.status(status)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_LENGTH, Long.toString(count))
                .contentType(AUDIO_MPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)));
        if (status == HttpStatus.PARTIAL_CONTENT) {
            response.header(
                    HttpHeaders.CONTENT_RANGE,
                    "bytes " + start + "-" + end + "/" + length
            );
        }
        return response.body(body);
    }
}
