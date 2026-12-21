package com.example.backend.web;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;

/**
 * 第一个接口：确认“服务活着”。
 */
@RestController
@RequestMapping("/api")
public class PingController {

    /** 从 application.yml 读取 spring.application.name，读不到就用默认值 backend */
    private final String appName;

    public PingController(@Value("${spring.application.name:backend}") String appName) {
        this.appName = appName;
    }

    @GetMapping("/ping")
    public ApiResponse<Map<String, Object>> ping() {
        return ApiResponse.ok(Map.of(
                "status", "ok",
                "app", appName
        ));
    }
}
