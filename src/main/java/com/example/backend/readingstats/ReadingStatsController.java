package com.example.backend.readingstats;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.readingstats.dto.ReadingStatsResponse;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/reading-stats")
@Tag(name = "阅读明细", description = "按书统计阅读时长和阅读金币")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class ReadingStatsController {

    private final ReadingStatsService readingStatsService;

    public ReadingStatsController(ReadingStatsService readingStatsService) {
        this.readingStatsService = readingStatsService;
    }

    @Operation(summary = "我的阅读明细")
    @GetMapping
    public ApiResponse<ReadingStatsResponse> summary(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(readingStatsService.summary(loginUser.getUserId()));
    }
}
