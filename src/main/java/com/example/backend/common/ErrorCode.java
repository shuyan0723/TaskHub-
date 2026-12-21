package com.example.backend.common;

/**
 * 业务错误码。
 *
 * code：给前端判断用的业务码（0 成功，非 0 失败）；
 * httpStatus：对应的 HTTP 状态码；
 * message：默认的英文错误提示文案（可以在抛出异常时覆盖）。
 */
public enum ErrorCode {

    SUCCESS(0, 200, "success"),
    BAD_REQUEST(40000, 400, "请求参数错误"),
    VALIDATION_ERROR(40001, 400, "参数校验失败"),
    UNAUTHORIZED(40100, 401, "未登录或登录已过期"),
    FORBIDDEN(40300, 403, "没有权限"),
    NOT_FOUND(40400, 404, "资源不存在"),
    METHOD_NOT_ALLOWED(40500, 405, "请求方法不支持"),
    CONFLICT(40900, 409, "资源冲突"),
    INTERNAL_ERROR(50000, 500, "服务器内部错误");

    private final int code;
    private final int httpStatus;
    private final String message;

    ErrorCode(int code, int httpStatus, String message) {
        this.code = code;
        this.httpStatus = httpStatus;
        this.message = message;
    }

    public int getCode() {
        return code;
    }

    public int getHttpStatus() {
        return httpStatus;
    }

    public String getMessage() {
        return message;
    }
}
