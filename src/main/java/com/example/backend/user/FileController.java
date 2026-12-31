package com.example.backend.user;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.Set;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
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

    private static final Logger log = LoggerFactory.getLogger(FileController.class);
    private static final Set<Integer> COVER_THUMB_WIDTHS = Set.of(240, 400, 600, 800);
    private static final float COVER_THUMB_QUALITY = 0.82f;

    private final AvatarStorageService avatarStorageService;
    private final Path coversRoot;
    private final Path coverThumbsRoot;

    public FileController(AvatarStorageService avatarStorageService,
                          @Value("${bookhub.storage.root:.local/storage}") String storageRoot) {
        this.avatarStorageService = avatarStorageService;
        this.coversRoot = Paths.get(storageRoot).toAbsolutePath().normalize().resolve("covers");
        this.coverThumbsRoot = coversRoot.getParent().resolve("cover-thumbs");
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
    public ResponseEntity<Resource> cover(
            @PathVariable String filename,
            @RequestParam(name = "w", required = false) Integer width) {
        if (filename == null || !filename.matches("[A-Za-z0-9._-]+")) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "封面不存在");
        }
        Path file = coversRoot.resolve(filename).normalize();
        if (!file.startsWith(coversRoot) || !Files.isRegularFile(file)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "封面不存在");
        }
        Path responseFile = file;
        if (width != null) {
            if (!COVER_THUMB_WIDTHS.contains(width)) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "封面尺寸不支持");
            }
            responseFile = thumbnail(file, width);
        }
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)))
                .body(new FileSystemResource(responseFile));
    }

    private Path thumbnail(Path source, int width) {
        Path target = coverThumbsRoot.resolve(String.valueOf(width)).resolve(source.getFileName());
        try {
            if (Files.isRegularFile(target)
                    && Files.getLastModifiedTime(target).compareTo(Files.getLastModifiedTime(source)) >= 0) {
                return target;
            }
            BufferedImage original = ImageIO.read(source.toFile());
            if (original == null || original.getWidth() <= width) {
                return source;
            }
            int height = Math.max(1, (int) Math.round(original.getHeight() * (width / (double) original.getWidth())));
            BufferedImage resized = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            Graphics2D graphics = resized.createGraphics();
            try {
                graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
                graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                graphics.drawImage(original, 0, 0, width, height, null);
            } finally {
                graphics.dispose();
            }
            Files.createDirectories(target.getParent());
            Path temporary = Files.createTempFile(target.getParent(), source.getFileName().toString() + "-", ".jpg");
            try {
                writeJpeg(resized, temporary);
                try {
                    Files.move(temporary, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
                } catch (IOException atomicMoveUnsupported) {
                    Files.move(temporary, target, StandardCopyOption.REPLACE_EXISTING);
                }
            } finally {
                Files.deleteIfExists(temporary);
            }
            return target;
        } catch (IOException | RuntimeException exception) {
            log.warn("Unable to create cover thumbnail {} w={}: {}", source.getFileName(), width, exception.getMessage());
            return source;
        }
    }

    private static void writeJpeg(BufferedImage image, Path target) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpg").next();
        ImageWriteParam parameters = writer.getDefaultWriteParam();
        parameters.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        parameters.setCompressionQuality(COVER_THUMB_QUALITY);
        try (ImageOutputStream output = ImageIO.createImageOutputStream(target.toFile())) {
            writer.setOutput(output);
            writer.write(null, new IIOImage(image, null, null), parameters);
        } finally {
            writer.dispose();
        }
    }
}
