package com.example.backend.ai;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * 读取项目根目录的 .env.local，仅用于本地开发时补齐未注入进程环境的变量。
 * 不输出变量值，避免 Key 进入日志。
 */
final class LocalEnv {

    private LocalEnv() {
    }

    static String get(String name) {
        Path envFile = Path.of(".env.local");
        if (!Files.isRegularFile(envFile)) {
            return "";
        }
        try {
            for (String line : Files.readAllLines(envFile, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (trimmed.startsWith("\uFEFF")) {
                    trimmed = trimmed.substring(1);
                }
                if (trimmed.isEmpty() || trimmed.startsWith("#")) {
                    continue;
                }
                int equals = trimmed.indexOf('=');
                if (equals <= 0) {
                    continue;
                }
                String key = trimmed.substring(0, equals).trim();
                if (!name.equals(key)) {
                    continue;
                }
                return stripQuotes(trimmed.substring(equals + 1).trim());
            }
        } catch (IOException ignored) {
            // 读取失败时交给调用方继续尝试环境变量。
        }
        return "";
    }

    private static String stripQuotes(String value) {
        if (value.length() >= 2
                && ((value.startsWith("\"") && value.endsWith("\""))
                || (value.startsWith("'") && value.endsWith("'")))) {
            return value.substring(1, value.length() - 1);
        }
        return value;
    }
}
