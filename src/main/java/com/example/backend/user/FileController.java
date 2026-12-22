package com.example.backend.user;

import java.time.Duration;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * 头像文件读取接口。头像不是敏感数据，GET 接口放行（见 SecurityConfig）。
 */
@RestController
@RequestMapping("/api/files")
@Tag(name = "文件", description = "头像文件")
public class FileController {

    private final AvatarStorageService avatarStorageService;

    public FileController(AvatarStorageService avatarStorageService) {
        this.avatarStorageService = avatarStorageService;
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
}
