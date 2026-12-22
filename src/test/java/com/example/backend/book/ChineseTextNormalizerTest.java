package com.example.backend.book;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ChineseTextNormalizerTest {

    @Test
    void convertsTraditionalChineseToSimplified() {
        assertThat(ChineseTextNormalizer.toSimplified("官場現形記 第一回 滬語開路"))
                .isEqualTo("官场现形记 第一回 沪语开路");
    }

    @Test
    void keepsEnglishTextUnchanged() {
        assertThat(ChineseTextNormalizer.toSimplified("BookHub English only"))
                .isEqualTo("BookHub English only");
    }

    @Test
    void removesEnglishSubtitleFromChineseDisplayTitle() {
        assertThat(ChineseTextNormalizer.cleanDisplayTitle(
                "滬語開路 = Conversational Exercises in the Shanghai Dialect"))
                .isEqualTo("沪语开路");
        assertThat(ChineseTextNormalizer.cleanDisplayTitle("BookHub = English Title"))
                .isEqualTo("BookHub = English Title");
    }

    @Test
    void removesGutenbergNameBraces() {
        assertThat(ChineseTextNormalizer.toSimplified("故事里的{文彥博}很聪明"))
                .isEqualTo("故事里的文彦博很聪明");
    }
}
