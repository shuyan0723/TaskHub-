package com.example.backend.user;

import java.time.Duration;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;

/**
 * 头像文件读取接口。头像不是敏感数据，GET 接口放行（见 SecurityConfig）。
 */
@RestController
@RequestMapping("/api/files")
@Tag(name = "文件", description = "头像文件")
public class FileController {

    private final AvatarStorageService avatarStorageService;
    private final Path coversRoot;

    public FileController(AvatarStorageService avatarStorageService,
                          @Value("${bookhub.storage.root:.local/storage}") String storageRoot) {
        this.avatarStorageService = avatarStorageService;
        this.coversRoot = Paths.get(storageRoot).toAbsolutePath().normalize().resolve("covers");
    }

    @Operation(summary = "读取头像文件")
    @GetMapping("/avatars/{filename}")
    public ResponseEntity<Resource> avatar(@PathVariable String filename) {
        Resource resource = avatarStorageService.loadAvatar(filename);
        MediaType mediaType = filename.toLowerCase().endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)))
                .body(resource);
    }

    @Operation(summary = "读取书籍封面文件")
    @GetMapping("/covers/{filename}")
    public ResponseEntity<Resource> cover(@PathVariable String filename) {
        if (filename == null || !filename.matches("[A-Za-z0-9._-]+")) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "封面不存在");
        }
        Path file = coversRoot.resolve(filename).normalize();
        if (!file.startsWith(coversRoot) || !Files.isRegularFile(file)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "封面不存在");
        }
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)))
                .body(new FileSystemResource(file));
    }
}
