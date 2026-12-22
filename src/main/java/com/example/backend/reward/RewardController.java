package com.example.backend.reward;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.reward.dto.ReadingRequest;
import com.example.backend.reward.dto.RewardSummaryResponse;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/rewards")
@Tag(name = "阅读奖励", description = "金币余额、阅读时长奖励和每日签到")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class RewardController {

    private final RewardService rewardService;

    public RewardController(RewardService rewardService) {
        this.rewardService = rewardService;
    }

    @Operation(summary = "获取奖励概览")
    @GetMapping("/summary")
    public ApiResponse<RewardSummaryResponse> summary(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(rewardService.summary(requireUser(loginUser)));
    }

    @Operation(summary = "上报阅读时长并计算金币")
    @PostMapping("/reading")
    public ApiResponse<RewardSummaryResponse> recordReading(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody ReadingRequest request) {
        return ApiResponse.ok(rewardService.recordReading(requireUser(loginUser), request.getSeconds()));
    }

    @Operation(summary = "每日签到领金币")
    @PostMapping("/checkin")
    public ApiResponse<RewardSummaryResponse> checkin(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(rewardService.checkin(requireUser(loginUser)));
    }

    @Operation(summary = "领取阅读任务奖励")
    @PostMapping("/tasks/{code}/claim")
    public ApiResponse<RewardSummaryResponse> claimTask(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable String code) {
        return ApiResponse.ok(rewardService.claimTask(requireUser(loginUser), code));
    }

    private Long requireUser(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
