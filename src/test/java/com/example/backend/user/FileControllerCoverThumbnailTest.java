package com.example.backend.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;

import com.example.backend.common.BusinessException;

class FileControllerCoverThumbnailTest {

    @TempDir
    Path storageRoot;

    @Test
    void createsAndReusesResizedCoverThumbnail() throws Exception {
        Path covers = Files.createDirectories(storageRoot.resolve("covers"));
        Path source = covers.resolve("sample-cover.jpg");
        ImageIO.write(new BufferedImage(864, 1152, BufferedImage.TYPE_INT_RGB), "jpg", source.toFile());
        FileController controller = controller();

        ResponseEntity<Resource> first = controller.cover("sample-cover.jpg", 600);
        ResponseEntity<Resource> second = controller.cover("sample-cover.jpg", 600);

        assertEquals(200, first.getStatusCode().value());
        Resource body = first.getBody();
        assertNotNull(body);
        assertEquals(600, ImageIO.read(body.getInputStream()).getWidth());
        assertEquals(200, second.getStatusCode().value());
        assertEquals(600, ImageIO.read(second.getBody().getInputStream()).getWidth());
        assertEquals(
                true,
                Files.isRegularFile(storageRoot.resolve("cover-thumbs").resolve("600").resolve("sample-cover.jpg")));
    }

    @Test
    void servesOriginalWhenWidthIsOmitted() throws Exception {
        Path covers = Files.createDirectories(storageRoot.resolve("covers"));
        Path source = covers.resolve("original.jpg");
        ImageIO.write(new BufferedImage(864, 1152, BufferedImage.TYPE_INT_RGB), "jpg", source.toFile());

        ResponseEntity<Resource> response = controller().cover("original.jpg", null);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(864, ImageIO.read(response.getBody().getInputStream()).getWidth());
    }

    @Test
    void rejectsUnsupportedThumbnailWidth() throws Exception {
        Path covers = Files.createDirectories(storageRoot.resolve("covers"));
        Path source = covers.resolve("sample.jpg");
        ImageIO.write(new BufferedImage(864, 1152, BufferedImage.TYPE_INT_RGB), "jpg", source.toFile());

        assertThrows(BusinessException.class, () -> controller().cover("sample.jpg", 333));
    }

    private FileController controller() {
        return new FileController(mock(AvatarStorageService.class), storageRoot.toString());
    }
}
