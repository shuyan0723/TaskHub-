package com.example.backend.common;

import java.time.Instant;

/**
 * 统一响应结构：所有接口都返回这个形状，前端只需要按一套规则解析。
 *
 * <pre>
 * {
 *   "code": 0,
 *   "message": "success",
 *   "data": { ... },
 *   "timestamp": "2026-12-21T..."
 * }
 * </pre>
 *
 * code = 0 表示成功；非 0 表示业务错误码（具体见 {@link ErrorCode}）。
 */
public class ApiResponse<T> {

    private final int code;
    private final String message;
    private final T data;
    private final Instant timestamp;

    private ApiResponse(int code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
        this.timestamp = Instant.now();
    }

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(ErrorCode.SUCCESS.getCode(), ErrorCode.SUCCESS.getMessage(), data);
    }

    public static <T> ApiResponse<T> ok() {
        return ok(null);
    }

    public static <T> ApiResponse<T> error(ErrorCode errorCode) {
        return error(errorCode.getCode(), errorCode.getMessage());
    }

    public static <T> ApiResponse<T> error(int code, String message) {
        return new ApiResponse<>(code, message, null);
    }

    public int getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }

    public T getData() {
        return data;
    }

    public Instant getTimestamp() {
        return timestamp;
    }
}
