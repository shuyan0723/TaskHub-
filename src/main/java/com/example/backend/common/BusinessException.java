package com.example.backend.common;

/**
 * 业务异常：Service 里遇到“可以预期的失败”（比如用户名已存在、资源不存在）时抛出它，
 * 由 {@link GlobalExceptionHandler} 统一转换成 JSON 响应。
 */
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    public BusinessException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }

    public BusinessException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
