package com.example.backend.web;

import java.util.Map;

import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;

@RestController
@RequestMapping("/api/game")
public class GameStatusController {

    @GetMapping("/status")
    public ApiResponse<Map<String, Boolean>> status() {
        boolean available = new ClassPathResource("static/game/index.html").exists();
        return ApiResponse.ok(Map.of("available", available));
    }
}
