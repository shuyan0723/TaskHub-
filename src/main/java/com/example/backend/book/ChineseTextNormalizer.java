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
        return ZhConverterUtil.toSimple(text);
    }
}
