package com.example.backend.user;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.stream.Stream;

import javax.imageio.ImageIO;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.user.dto.AvatarPreviewResponse;
import com.example.backend.user.dto.UserResponse;

@Service
public class AvatarStorageService {

    private static final Logger log = LoggerFactory.getLogger(AvatarStorageService.class);
    private static final long MAX_AVATAR_BYTES = 5L * 1024 * 1024;
    private static final String URL_PREFIX = "/api/files/avatars/";

    private final UserRepository userRepository;
    private final Path avatarsRoot;

    public AvatarStorageService(UserRepository userRepository,
                                @Value("${bookhub.storage.root:.local/storage}") String storageRoot) {
        this.userRepository = userRepository;
        this.avatarsRoot = Paths.get(storageRoot).toAbsolutePath().normalize().resolve("avatars");
    }

    @Transactional
    public UserResponse upload(Long userId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "头像文件不能为空");
        }
        if (file.getSize() > MAX_AVATAR_BYTES) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "头像不能超过 5MB");
        }

        String extension = extensionFor(file.getContentType());
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "读取头像失败");
        }
        validateImage(bytes, ErrorCode.BAD_REQUEST, "头像必须是有效的 JPG 或 PNG 图片");
        return storeAvatar(userId, bytes, extension);
    }

    /**
     * 保存 AI 生成的头像预览，不立即替换用户当前头像。同一用户只保留最新一张预览。
     */
    public AvatarPreviewResponse savePreview(Long userId, byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "AI 头像生成失败，请稍后重试");
        }
        if (bytes.length > MAX_AVATAR_BYTES) {
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "AI 生成的头像过大，请稍后重试");
        }
        validateImage(bytes, ErrorCode.INTERNAL_ERROR, "AI 头像生成失败，请稍后重试");
        if (!userRepository.existsById(userId)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "用户不存在");
        }
        String extension = isPng(bytes) ? "png" : "jpg";
        try {
            Files.createDirectories(avatarsRoot);
            deletePreviews(userId);
            String filename = previewPrefix(userId) + UUID.randomUUID().toString().replace("-", "")
                    + "." + extension;
            Path target = avatarsRoot.resolve(filename).normalize();
            if (!target.startsWith(avatarsRoot)) {
                throw new IllegalStateException("非法头像路径");
            }
            Files.write(target, bytes);
            return new AvatarPreviewResponse(filename, URL_PREFIX + filename);
        } catch (IOException ex) {
            log.error("Failed to store avatar preview for user {}", userId, ex);
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "保存头像预览失败");
        }
    }

    /**
     * 把用户确认的预览图片设为当前头像，并清理预览文件。
     */
    @Transactional
    public UserResponse applyPreview(Long userId, String previewId) {
        if (previewId == null || !previewId.matches("[A-Za-z0-9._-]+")
                || !previewId.startsWith(previewPrefix(userId))) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "预览头像不存在，请重新生成");
        }
        Path previewFile = avatarsRoot.resolve(previewId).normalize();
        if (!previewFile.startsWith(avatarsRoot) || !Files.isRegularFile(previewFile)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "预览头像不存在，请重新生成");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "用户不存在"));
        try {
            byte[] bytes = Files.readAllBytes(previewFile);
            validateImage(bytes, ErrorCode.INTERNAL_ERROR, "AI 头像生成失败，请稍后重试");
            String extension = previewId.toLowerCase().endsWith(".png") ? "png" : "jpg";
            String filename = "user-" + userId + "-" + UUID.randomUUID().toString().replace("-", "")
                    + "." + extension;
            Path target = avatarsRoot.resolve(filename).normalize();
            if (!target.startsWith(avatarsRoot)) {
                throw new IllegalStateException("非法头像路径");
            }
            Files.write(target, bytes);
            deleteOldAvatar(user.getAvatarUrl());
            user.setAvatarUrl(URL_PREFIX + filename);
            userRepository.saveAndFlush(user);
        } catch (IOException ex) {
            log.error("Failed to apply avatar preview for user {}", userId, ex);
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "保存头像失败");
        }
        try {
            Files.deleteIfExists(previewFile);
        } catch (IOException ex) {
            log.warn("Failed to delete avatar preview {}", previewId, ex);
        }
        return UserResponse.from(user);
    }

    private String previewPrefix(Long userId) {
        return "preview-user-" + userId + "-";
    }

    private void deletePreviews(Long userId) {
        if (!Files.isDirectory(avatarsRoot)) {
            return;
        }
        String prefix = previewPrefix(userId);
        try (Stream<Path> files = Files.list(avatarsRoot)) {
            files.filter(Files::isRegularFile)
                    .filter(file -> file.getFileName().toString().startsWith(prefix))
                    .forEach(file -> {
                        try {
                            Files.deleteIfExists(file);
                        } catch (IOException ex) {
                            log.warn("Failed to delete old avatar preview {}", file.getFileName(), ex);
                        }
                    });
        } catch (IOException ex) {
            log.warn("Failed to list avatar previews for user {}", userId, ex);
        }
    }

    private void validateImage(byte[] bytes, ErrorCode errorCode, String errorMessage) {
        try {
            if (ImageIO.read(new ByteArrayInputStream(bytes)) == null) {
                throw new BusinessException(errorCode, errorMessage);
            }
        } catch (IOException ex) {
            throw new BusinessException(errorCode, errorMessage);
        }
    }

    private boolean isPng(byte[] bytes) {
        return bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 'P'
                && bytes[2] == 'N'
                && bytes[3] == 'G';
    }

    private UserResponse storeAvatar(Long userId, byte[] bytes, String extension) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "用户不存在"));

        try {
            Files.createDirectories(avatarsRoot);
            String filename = "user-" + userId + "-" + UUID.randomUUID().toString().replace("-", "")
                    + "." + extension;
            Path target = avatarsRoot.resolve(filename).normalize();
            if (!target.startsWith(avatarsRoot)) {
                throw new IllegalStateException("非法头像路径");
            }
            Files.write(target, bytes);
            deleteOldAvatar(user.getAvatarUrl());
            user.setAvatarUrl(URL_PREFIX + filename);
            userRepository.saveAndFlush(user);
            return UserResponse.from(user);
        } catch (IOException ex) {
            log.error("Failed to store avatar for user {}", userId, ex);
            throw new BusinessException(ErrorCode.INTERNAL_ERROR, "保存头像失败");
        }
    }

    public Resource loadAvatar(String filename) {
        if (filename == null || !filename.matches("[A-Za-z0-9._-]+")) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "头像不存在");
        }
        Path file = avatarsRoot.resolve(filename).normalize();
        if (!file.startsWith(avatarsRoot) || !Files.isRegularFile(file)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "头像不存在");
        }
        return new FileSystemResource(file);
    }

    private String extensionFor(String contentType) {
        if ("image/jpeg".equalsIgnoreCase(contentType) || "image/jpg".equalsIgnoreCase(contentType)) {
            return "jpg";
        }
        if ("image/png".equalsIgnoreCase(contentType)) {
            return "png";
        }
        throw new BusinessException(ErrorCode.BAD_REQUEST, "只支持 JPG 或 PNG 头像");
    }

    private void deleteOldAvatar(String avatarUrl) {
        if (avatarUrl == null || !avatarUrl.startsWith(URL_PREFIX)) {
            return;
        }
        String oldName = avatarUrl.substring(URL_PREFIX.length());
        if (!oldName.matches("[A-Za-z0-9._-]+")) {
            return;
        }
        try {
            Files.deleteIfExists(avatarsRoot.resolve(oldName).normalize());
        } catch (IOException ex) {
            log.warn("Failed to delete old avatar {}", oldName, ex);
        }
    }
}
