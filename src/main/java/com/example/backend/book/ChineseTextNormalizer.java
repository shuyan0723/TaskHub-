package com.example.backend.book;

import com.github.houbb.opencc4j.util.ZhConverterUtil;

/**
 * 中文公版书统一转换为简体字；英文和其他语言内容原样保留。
 */
public final class ChineseTextNormalizer {

    private ChineseTextNormalizer() {
    }

    public static String toSimplified(String text) {
        if (text == null || text.isEmpty()) {
            return text;
        }
        return ZhConverterUtil.toSimple(text)
                .replace("{", "")
                .replace("}", "");
    }

    /**
     * 中文主标题后如果跟着 “= English subtitle” 这类英文副标题，展示时只保留中文主标题。
     * 例如：滬語開路 = Conversational Exercises in the Shanghai Dialect → 沪语开路。
     */
    public static String cleanDisplayTitle(String title) {
        String simplified = toSimplified(title);
        if (simplified == null || simplified.isBlank()) {
            return simplified;
        }
        String normalized = simplified.replace('＝', '=');
        int separator = normalized.indexOf('=');
        if (separator <= 0) {
            return normalized;
        }
        String mainTitle = normalized.substring(0, separator).trim();
        String subtitle = normalized.substring(separator + 1).trim();
        if (!mainTitle.isEmpty() && containsChinese(mainTitle) && subtitle.matches(".*[A-Za-z].*")) {
            return mainTitle;
        }
        return normalized;
    }

    private static boolean containsChinese(String value) {
        return value.codePoints().anyMatch(codePoint ->
                Character.UnicodeScript.of(codePoint) == Character.UnicodeScript.HAN);
    }
}
