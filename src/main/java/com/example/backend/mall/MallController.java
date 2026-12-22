package com.example.backend.mall;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.mall.dto.CreateMallOrderRequest;
import com.example.backend.mall.dto.MallOrderResponse;
import com.example.backend.mall.dto.MallProductResponse;
import com.example.backend.security.LoginUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/mall")
@Tag(name = "福利商城", description = "金币抵扣购物（演示支付）")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class MallController {

    private final MallService mallService;

    public MallController(MallService mallService) {
        this.mallService = mallService;
    }

    @Operation(summary = "获取福利商城商品")
    @GetMapping("/products")
    public ApiResponse<List<MallProductResponse>> products() {
        return ApiResponse.ok(mallService.products());
    }

    @Operation(summary = "获取我的兑换订单")
    @GetMapping("/orders")
    public ApiResponse<List<MallOrderResponse>> orders(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser) {
        return ApiResponse.ok(mallService.orders(requireUser(loginUser)));
    }

    @Operation(summary = "创建商城订单（演示支付）")
    @PostMapping("/orders")
    public ApiResponse<MallOrderResponse> createOrder(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @Valid @RequestBody CreateMallOrderRequest request) {
        return ApiResponse.ok(mallService.createOrder(
                requireUser(loginUser), request.getProductId(), request.getCoinsToUse()));
    }

    private Long requireUser(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
