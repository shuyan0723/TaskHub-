package com.example.backend.reader;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.junit.jupiter.api.Test;

class ReaderTtsServiceDecodeTest {

    @Test
    void decodesMiniMaxHexAudioPayload() {
        byte[] mp3 = "ID3\u0004\u0000\u0000".getBytes(StandardCharsets.ISO_8859_1);
        String hex = "494433040000";

        assertArrayEquals(mp3, ReaderTtsService.decodeAudio(hex));
    }

    @Test
    void keepsBase64Fallback() {
        byte[] audio = new byte[] { (byte) 0xff, (byte) 0xfb, 0x10, 0x20 };
        String encoded = Base64.getEncoder().encodeToString(audio);

        assertArrayEquals(audio, ReaderTtsService.decodeAudio(encoded));
    }
}
