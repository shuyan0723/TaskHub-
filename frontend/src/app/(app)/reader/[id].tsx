import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWindowDimensions } from 'react-native';

import { booksApi } from '@/api/books';
import { shelfApi } from '@/api/shelf';
import { useReadingReward } from '@/hooks/useReadingReward';
import { COLORS } from '@/theme';
import { useColorMode } from '@/themeMode';
import { useThemedStyles } from '@/themedStyles';
import type { Book, ChapterContent, ChapterSummary } from '@/types/book';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';
import { paginateText } from '@/utils/paginateText';

const PAPER_BACKGROUND = '#fbf7ee';
const DEFAULT_FONT_SIZE = 18;
const FONT_SIZE_MIN = 14;
const FONT_SIZE_MAX = 26;
const PAGE_LINE_HEIGHT = 31;
const BRIGHTNESS_MIN = 0.55;
const BRIGHTNESS_MAX = 1;
const DEFAULT_BRIGHTNESS = 1;
const DEFAULT_READER_TONE = 0.5;
const AUTO_PLAY_MIN_SECONDS = 3;
const AUTO_PLAY_MAX_SECONDS = 17;
const DEFAULT_AUTO_PLAY_SECONDS = 10;
const SLIDER_THUMB_SIZE = 22;
const CHAPTER_ROW_HEIGHT = 52;

interface ReaderPalette {
  background: string;
  text: string;
}

const READER_PALETTES = {
  dayCool: { background: '#f5f8fc', text: '#1f2937' },
  dayNeutral: { background: PAPER_BACKGROUND, text: '#1f2937' },
  dayWarm: { background: '#f5ead2', text: '#3b2f1f' },
  nightCool: { background: '#111827', text: '#e2e8f0' },
  nightNeutral: { background: '#18181b', text: '#f1f5f9' },
  nightWarm: { background: '#1f1813', text: '#f0e6d2' },
} as const;

function mixHexColor(from: string, to: string, ratio: number): string {
  const amount = Math.max(0, Math.min(1, ratio));
  const fromHex = from.replace('#', '');
  const toHex = to.replace('#', '');
  const mixChannel = (start: number) => {
    const fromChannel = parseInt(fromHex.slice(start, start + 2), 16);
    const toChannel = parseInt(toHex.slice(start, start + 2), 16);
    return Math.round(fromChannel + (toChannel - fromChannel) * amount)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${mixChannel(0)}${mixChannel(2)}${mixChannel(4)}`;
}

function getReaderPalette(isDark: boolean, tone: number): ReaderPalette {
  const cool = isDark ? READER_PALETTES.nightCool : READER_PALETTES.dayCool;
  const neutral = isDark ? READER_PALETTES.nightNeutral : READER_PALETTES.dayNeutral;
  const warm = isDark ? READER_PALETTES.nightWarm : READER_PALETTES.dayWarm;
  if (tone <= 0.5) {
    const ratio = tone * 2;
    return {
      background: mixHexColor(cool.background, neutral.background, ratio),
      text: mixHexColor(cool.text, neutral.text, ratio),
    };
  }
  const ratio = (tone - 0.5) * 2;
  return {
    background: mixHexColor(neutral.background, warm.background, ratio),
    text: mixHexColor(neutral.text, warm.text, ratio),
  };
}

interface ReaderSliderProps {
  value: number;
  onChange: (value: number) => void;
  leftLabel: string;
  rightLabel: string;
  label: string;
}

function ReaderSlider({
  value,
  onChange,
  leftLabel,
  rightLabel,
  label,
}: ReaderSliderProps) {
  const styles = useThemedStyles(baseStyles);
  const [width, setWidth] = useState(0);
  const ratio = Math.max(0, Math.min(1, value));
  const usableWidth = Math.max(1, width - SLIDER_THUMB_SIZE);
  const thumbLeft = ratio * usableWidth;
  const fillWidth = thumbLeft + SLIDER_THUMB_SIZE / 2;

  const handleLocation = useCallback((locationX: number) => {
    if (width <= 0) {
      return;
    }
    const usable = Math.max(1, width - SLIDER_THUMB_SIZE);
    const next = Math.max(
      0,
      Math.min(1, (locationX - SLIDER_THUMB_SIZE / 2) / usable),
    );
    onChange(next);
  }, [onChange, width]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => handleLocation(event.nativeEvent.locationX),
        onPanResponderMove: (event) => handleLocation(event.nativeEvent.locationX),
        onPanResponderTerminationRequest: () => false,
      }),
    [handleLocation],
  );

  return (
    <View style={styles.sliderRow}>
      <Text style={styles.sliderLabel}>{leftLabel}</Text>
      <View
        style={styles.slider}
        accessibilityLabel={label}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View pointerEvents="none" style={styles.sliderTrack} />
        <View pointerEvents="none" style={[styles.sliderFill, { width: fillWidth }]} />
        <View
          pointerEvents="none"
          style={[
            styles.sliderThumb,
            {
              left: thumbLeft,
              backgroundColor: '#ffffff',
              borderColor: COLORS.primary,
            },
          ]}
        />
      </View>
      <Text style={styles.sliderLabel}>{rightLabel}</Text>
    </View>
  );
}

export default function ReaderScreen() {
  const styles = useThemedStyles(baseStyles);
  const { isDark, toggleMode } = useColorMode();
  const params = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const bookId = Number(params.id);
  const contentRequestRef = useRef(0);
  const pageListRef = useRef<FlatList<string>>(null);
  const pendingPageRef = useRef<number | 'last' | null>(null);
  const latestProgressRef = useRef<{ chapterId: number; pageIndex: number } | null>(null);

  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [content, setContent] = useState<ChapterContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuMode, setMenuMode] = useState<'menu' | 'chapters'>('menu');
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoPlaySeconds, setAutoPlaySeconds] = useState(DEFAULT_AUTO_PLAY_SECONDS);
  const [readerFontSize, setReaderFontSize] = useState(DEFAULT_FONT_SIZE);
  const [readerBrightness, setReaderBrightness] = useState(DEFAULT_BRIGHTNESS);
  const [readerTone, setReaderTone] = useState(DEFAULT_READER_TONE);

  const readerPalette = useMemo(
    () => getReaderPalette(isDark, readerTone),
    [isDark, readerTone],
  );
  const readerBackground = readerPalette.background;
  const readerText = readerPalette.text;
  const readerLineHeight = Math.round(readerFontSize * (PAGE_LINE_HEIGHT / DEFAULT_FONT_SIZE));

  const loadBook = useCallback(async () => {
    if (!Number.isInteger(bookId) || bookId <= 0) {
      setError('无效的书籍 ID');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [bookData, chapterList, progress] = await Promise.all([
        booksApi.getById(bookId),
        booksApi.chapters(bookId),
        shelfApi.getProgress(bookId).catch(() => null),
      ]);
      setBook(bookData);
      setChapters(chapterList);
      if (chapterList.length > 0) {
        const progressIdIndex = progress
          ? chapterList.findIndex((chapter) => chapter.id === progress.chapterId)
          : -1;
        const progressIndex = progressIdIndex >= 0
          ? progressIdIndex
          : Math.min(progress?.chapterIndex ?? 0, chapterList.length - 1);
        setChapterIndex(progressIndex);
        pendingPageRef.current = progressIdIndex >= 0
          ? Math.max(0, progress?.pageIndex ?? 0)
          : 0;
      } else {
        setChapterIndex(0);
      }
      if (chapterList.length === 0) {
        setError('这本书还没有可阅读的章节');
      }
    } catch (err) {
      setError(getErrorMessage(err, '加载书籍失败'));
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    void loadBook();
  }, [loadBook]);

  useEffect(() => {
    const chapter = chapters[chapterIndex];
    if (!chapter) {
      setContent(null);
      return;
    }
    const requestId = ++contentRequestRef.current;
    setContent(null);
    setPageIndex(0);
    setContentLoading(true);
    setError(null);
    booksApi
      .chapter(bookId, chapter.id)
      .then((data) => {
        if (requestId !== contentRequestRef.current) {
          return;
        }
        setContent(data);
      })
      .catch((err) => {
        if (requestId === contentRequestRef.current) {
          setError(getErrorMessage(err, '加载章节失败'));
        }
      })
      .finally(() => {
        if (requestId === contentRequestRef.current) {
          setContentLoading(false);
        }
      });
  }, [bookId, chapters, chapterIndex, reloadKey]);

  const isChinese = book?.language?.toLowerCase().startsWith('zh') ?? true;
  const charsPerLine = Math.max(
    isChinese ? 8 : 14,
    Math.floor(
      (width - 44) / (isChinese ? readerFontSize : readerFontSize * 0.51),
    ),
  );
  const linesPerPage = Math.max(8, Math.floor((height - 320) / readerLineHeight));
  const pages = useMemo(
    () => (content ? paginateText(content.content, charsPerLine, linesPerPage) : []),
    [charsPerLine, content, linesPerPage],
  );

  useEffect(() => {
    if (pageIndex >= pages.length) {
      setPageIndex(0);
    }
  }, [pageIndex, pages.length]);

  useEffect(() => {
    if (
      pendingPageRef.current === null ||
      pages.length === 0 ||
      contentLoading ||
      loading ||
      error
    ) {
      return;
    }
    const target = pendingPageRef.current === 'last'
      ? pages.length - 1
      : Math.min(pendingPageRef.current, pages.length - 1);
    pendingPageRef.current = null;
    setPageIndex(target);
    requestAnimationFrame(() => {
      pageListRef.current?.scrollToIndex({ index: target, animated: false });
    });
  }, [content?.chapterId, contentLoading, error, loading, pages.length]);

  useEffect(() => {
    if (!content || contentLoading || loading || error || pages.length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      void shelfApi.saveProgress(bookId, content.chapterId, pageIndex).catch(() => undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [bookId, content, contentLoading, error, loading, pageIndex, pages.length]);

  useEffect(() => {
    if (content && !contentLoading && !error && pages.length > 0) {
      latestProgressRef.current = {
        chapterId: content.chapterId,
        pageIndex,
      };
    }
  }, [content, contentLoading, error, pageIndex, pages.length]);

  useEffect(() => {
    return () => {
      const latest = latestProgressRef.current;
      if (latest) {
        void shelfApi.saveProgress(bookId, latest.chapterId, latest.pageIndex).catch(() => undefined);
      }
    };
  }, [bookId]);

  useReadingReward(Boolean(content) && !contentLoading && !loading && !error);

  const hasPrevChapter = chapterIndex > 0;
  const hasNextChapter = chapterIndex < chapters.length - 1;

  const scrollToPage = useCallback((index: number) => {
    setPageIndex(index);
    pageListRef.current?.scrollToIndex({ index, animated: true });
  }, []);

  const changeChapter = useCallback((delta: number, targetPage: number | 'last') => {
    if (contentLoading) {
      return;
    }
    setPageIndex(0);
    pendingPageRef.current = targetPage;
    setChapterIndex((index) => Math.max(0, Math.min(chapters.length - 1, index + delta)));
  }, [chapters.length, contentLoading]);

  const handlePrevPage = useCallback(() => {
    if (pageIndex > 0) {
      scrollToPage(pageIndex - 1);
    } else if (chapterIndex > 0) {
      changeChapter(-1, 'last');
    }
  }, [changeChapter, chapterIndex, pageIndex, scrollToPage]);

  const handleNextPage = useCallback(() => {
    if (pageIndex < pages.length - 1) {
      scrollToPage(pageIndex + 1);
    } else if (chapterIndex < chapters.length - 1) {
      changeChapter(1, 0);
    }
  }, [changeChapter, chapterIndex, chapters.length, pageIndex, pages.length, scrollToPage]);

  const openMenu = useCallback(() => {
    setMenuMode('menu');
    setMenuVisible(true);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuVisible(false);
  }, []);

  const goToChapter = useCallback((index: number) => {
    if (index < 0 || index >= chapters.length) {
      return;
    }
    setMenuVisible(false);
    if (index === chapterIndex) {
      return;
    }
    setPageIndex(0);
    pendingPageRef.current = 0;
    setChapterIndex(index);
  }, [chapterIndex, chapters.length]);

  const readerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (event, gesture) => {
          const { dx, dy, vx } = gesture;
          const horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
          if (horizontal && (Math.abs(dx) > 40 || (Math.abs(dx) > 16 && Math.abs(vx) > 0.35))) {
            if (dx < 0) {
              handleNextPage();
            } else {
              handlePrevPage();
            }
            return;
          }
          if (Math.abs(dx) > 12 || Math.abs(dy) > 12) {
            return;
          }
          const x = event.nativeEvent.locationX;
          if (x < width / 3) {
            handlePrevPage();
          } else if (x > (width * 2) / 3) {
            handleNextPage();
          } else {
            openMenu();
          }
        },
      }),
    [handleNextPage, handlePrevPage, openMenu, width],
  );

  const currentChapterTitle = content?.title ?? chapters[chapterIndex]?.title ?? '正文';
  const sheetListHeight = Math.max(240, Math.min(height * 0.66, 560));
  const autoPlaySpeedRatio =
    (AUTO_PLAY_MAX_SECONDS - autoPlaySeconds) / (AUTO_PLAY_MAX_SECONDS - AUTO_PLAY_MIN_SECONDS);
  const fontSizeRatio =
    (readerFontSize - FONT_SIZE_MIN) / (FONT_SIZE_MAX - FONT_SIZE_MIN);
  const brightnessRatio =
    (readerBrightness - BRIGHTNESS_MIN) / (BRIGHTNESS_MAX - BRIGHTNESS_MIN);
  const readerToneLabel =
    readerTone < 0.45 ? '偏冷' : readerTone > 0.55 ? '偏暖' : '适中';

  const handleAutoPlaySpeedChange = useCallback((ratio: number) => {
    setAutoPlaySeconds(
      Math.round(
        AUTO_PLAY_MAX_SECONDS - ratio * (AUTO_PLAY_MAX_SECONDS - AUTO_PLAY_MIN_SECONDS),
      ),
    );
  }, []);

  const handleFontSizeChange = useCallback((ratio: number) => {
    setReaderFontSize(
      Math.round(FONT_SIZE_MIN + ratio * (FONT_SIZE_MAX - FONT_SIZE_MIN)),
    );
  }, []);

  const handleBrightnessChange = useCallback((ratio: number) => {
    setReaderBrightness(
      Math.round(
        (BRIGHTNESS_MIN + ratio * (BRIGHTNESS_MAX - BRIGHTNESS_MIN)) * 100,
      ) / 100,
    );
  }, []);

  useEffect(() => {
    if (!autoPlay || menuVisible || contentLoading || loading || error || pages.length === 0) {
      return;
    }
    if (pageIndex >= pages.length - 1 && chapterIndex >= chapters.length - 1) {
      setAutoPlay(false);
      showMessage('已到最后一页', '自动播放已停止');
      return;
    }
    const timer = setTimeout(() => {
      handleNextPage();
    }, autoPlaySeconds * 1000);
    return () => clearTimeout(timer);
  }, [
    autoPlaySeconds,
    autoPlay,
    chapterIndex,
    chapters.length,
    contentLoading,
    error,
    handleNextPage,
    loading,
    menuVisible,
    pageIndex,
    pages.length,
  ]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '阅读',
          headerStyle: { backgroundColor: readerBackground },
          headerTintColor: readerText,
        }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error && chapters.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">无法打开这本书</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {error}
          </Text>
          <Button
            mode="contained"
            onPress={() => {
              void loadBook();
            }}
          >
            重试
          </Button>
        </View>
      ) : (
        <View style={[styles.screen, { backgroundColor: readerBackground }]}>
          <View style={styles.topMeta}>
            <Text variant="labelLarge" style={styles.bookLabel} numberOfLines={1}>
              {book?.title ?? ''}
            </Text>
            <Text
              variant="titleLarge"
              style={[styles.chapterTitle, { color: readerText }]}
            >
              {currentChapterTitle}
            </Text>
            <Text variant="labelSmall" style={styles.chapterMeta}>
              第 {chapterIndex + 1} / {chapters.length} 章
            </Text>
          </View>

          <View style={styles.body}>
            {contentLoading ? (
              <ActivityIndicator style={styles.contentLoader} color={COLORS.primary} />
            ) : error ? (
              <View style={styles.contentError}>
                <Text style={styles.errorText}>{error}</Text>
                <Button
                  mode="outlined"
                  onPress={() => setReloadKey((value) => value + 1)}
                >
                  重新加载章节
                </Button>
              </View>
            ) : pages.length > 0 ? (
              <>
                <FlatList
                  ref={pageListRef}
                  key={content?.chapterId ?? 'reader-pages'}
                  data={pages}
                  keyExtractor={(_, index) => String(index)}
                  renderItem={({ item }) => (
                    <View style={[styles.page, { width }]}>
                      <Text
                        style={[
                          styles.text,
                          {
                            color: readerText,
                            fontSize: readerFontSize,
                            lineHeight: readerLineHeight,
                          },
                        ]}
                      >
                        {item}
                      </Text>
                    </View>
                  )}
                  horizontal
                  pagingEnabled
                  scrollEnabled={false}
                  bounces={false}
                  showsHorizontalScrollIndicator={false}
                  getItemLayout={(_, index) => ({
                    length: width,
                    offset: width * index,
                    index,
                  })}
                  initialNumToRender={1}
                  windowSize={3}
                  style={styles.pageList}
                />
                <View
                  style={styles.gestureLayer}
                  {...readerPanResponder.panHandlers}
                  accessible={false}
                />
              </>
            ) : (
              <Text variant="bodySmall" style={styles.emptyText}>
                这一章暂时没有正文。
              </Text>
            )}
          </View>

          <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <View style={styles.navRow}>
              <Button
                mode="outlined"
                disabled={contentLoading || (pageIndex === 0 && !hasPrevChapter)}
                onPress={handlePrevPage}
                style={styles.navButton}
              >
                上一页
              </Button>
              <Text style={styles.navIndex}>
                {contentLoading
                  ? '载入中'
                  : pages.length > 0
                    ? `第 ${pageIndex + 1} / ${pages.length} 页`
                    : ''}
              </Text>
              <Button
                mode="outlined"
                disabled={
                  contentLoading ||
                  (pages.length === 0 && !hasNextChapter) ||
                  (pageIndex >= pages.length - 1 && !hasNextChapter)
                }
                onPress={handleNextPage}
                style={styles.navButton}
              >
                下一页
              </Button>
            </View>
            <Text style={styles.rewardHint}>
              左右滑动或点击两侧翻页 · 点击中间打开菜单
            </Text>
          </View>

          {readerBrightness < 1 ? (
            <View
              pointerEvents="none"
              style={[
                styles.brightnessOverlay,
                { opacity: 1 - readerBrightness },
              ]}
            />
          ) : null}

          <Modal
            visible={menuVisible}
            transparent
            animationType="slide"
            onRequestClose={closeMenu}
          >
            <View style={styles.modalOverlay}>
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={closeMenu}
                accessibilityLabel="关闭阅读菜单"
              />
              <View style={[styles.sheetWrap, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                <Card style={styles.menuSheet} mode="elevated">
                  <Card.Content>
                    {menuMode === 'chapters' ? (
                      <>
                        <View style={styles.sheetHeader}>
                          <Pressable
                            onPress={() => setMenuMode('menu')}
                            accessibilityRole="button"
                            accessibilityLabel="返回阅读菜单"
                            style={styles.sheetClose}
                          >
                            <MaterialCommunityIcons
                              name="arrow-left"
                              size={24}
                              color={COLORS.textMuted}
                            />
                          </Pressable>
                          <View style={styles.sheetHeaderText}>
                            <Text variant="titleLarge" style={styles.sheetTitle}>
                              章节目录
                            </Text>
                            <Text
                              variant="bodySmall"
                              style={styles.sheetBookTitle}
                              numberOfLines={1}
                            >
                              {book?.title ?? ''}
                            </Text>
                          </View>
                          <Pressable
                            onPress={closeMenu}
                            accessibilityRole="button"
                            accessibilityLabel="关闭章节目录"
                            style={styles.sheetClose}
                          >
                            <MaterialCommunityIcons
                              name="close"
                              size={24}
                              color={COLORS.textMuted}
                            />
                          </Pressable>
                        </View>
                        <FlatList
                          data={chapters}
                          keyExtractor={(item) => String(item.id)}
                          style={{ maxHeight: sheetListHeight }}
                          showsVerticalScrollIndicator={false}
                          initialScrollIndex={
                            chapters.length > 0
                              ? Math.max(0, Math.min(chapterIndex - 2, chapters.length - 1))
                              : undefined
                          }
                          getItemLayout={(_, index) => ({
                            length: CHAPTER_ROW_HEIGHT,
                            offset: CHAPTER_ROW_HEIGHT * index,
                            index,
                          })}
                          renderItem={({ item, index }) => {
                            const active = index === chapterIndex;
                            return (
                              <Pressable
                                onPress={() => goToChapter(index)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                style={[
                                  styles.chapterRow,
                                  active && styles.chapterRowActive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.chapterNumber,
                                    active && styles.chapterTextActive,
                                  ]}
                                >
                                  {index + 1}
                                </Text>
                                <Text
                                  style={[
                                    styles.chapterRowTitle,
                                    active && styles.chapterTextActive,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {item.title}
                                </Text>
                                {active ? (
                                  <Text style={styles.chapterCurrent}>当前</Text>
                                ) : null}
                              </Pressable>
                            );
                          }}
                        />
                      </>
                    ) : (
                      <>
                        <View style={styles.sheetHeader}>
                          <View style={styles.sheetHeaderText}>
                            <Text variant="titleLarge" style={styles.sheetTitle}>
                              阅读菜单
                            </Text>
                            <Text
                              variant="bodySmall"
                              style={styles.sheetBookTitle}
                              numberOfLines={1}
                            >
                              {book?.title ?? ''}
                            </Text>
                            <Text
                              variant="bodySmall"
                              style={styles.sheetChapterTitle}
                              numberOfLines={1}
                            >
                              {currentChapterTitle} · 第 {chapterIndex + 1} / {chapters.length} 章
                            </Text>
                          </View>
                          <Pressable
                            onPress={closeMenu}
                            accessibilityRole="button"
                            accessibilityLabel="关闭阅读菜单"
                            style={styles.sheetClose}
                          >
                            <MaterialCommunityIcons
                              name="close"
                              size={24}
                              color={COLORS.textMuted}
                            />
                          </Pressable>
                        </View>
                        <ScrollView
                          style={{ maxHeight: sheetListHeight }}
                          showsVerticalScrollIndicator={false}
                        >
                          <Pressable
                            onPress={toggleMode}
                            accessibilityRole="button"
                            accessibilityLabel="切换夜间模式"
                            style={({ pressed }) => [
                              styles.menuRow,
                              pressed && styles.rowPressed,
                            ]}
                          >
                            <View style={styles.menuIcon}>
                              <MaterialCommunityIcons
                                name={isDark ? 'weather-sunny' : 'weather-night'}
                                size={22}
                                color={COLORS.primary}
                              />
                            </View>
                            <View style={styles.menuText}>
                              <Text style={styles.menuLabel}>夜间模式</Text>
                              <Text style={styles.menuDescription}>切换日间、夜间阅读主题</Text>
                            </View>
                            <Text style={styles.menuValue}>{isDark ? '已开启' : '未开启'}</Text>
                          </Pressable>
                          <View style={styles.menuRow}>
                            <View style={styles.menuIcon}>
                              <MaterialCommunityIcons
                                name="format-size"
                                size={22}
                                color={COLORS.primary}
                              />
                            </View>
                            <View style={styles.menuText}>
                              <Text style={styles.menuLabel}>字体大小</Text>
                              <Text style={styles.menuDescription}>拖动滑块调整正文字号</Text>
                            </View>
                            <Text style={styles.menuValue}>{readerFontSize}</Text>
                          </View>
                          <View style={styles.sliderControl}>
                            <ReaderSlider
                              value={fontSizeRatio}
                              onChange={handleFontSizeChange}
                              leftLabel="小"
                              rightLabel="大"
                              label="字体大小"
                            />
                          </View>
                          <View style={styles.menuRow}>
                            <View style={styles.menuIcon}>
                              <MaterialCommunityIcons
                                name="brightness-6"
                                size={22}
                                color={COLORS.primary}
                              />
                            </View>
                            <View style={styles.menuText}>
                              <Text style={styles.menuLabel}>阅读亮度</Text>
                              <Text style={styles.menuDescription}>调整阅读页亮度</Text>
                            </View>
                            <Text style={styles.menuValue}>
                              {Math.round(readerBrightness * 100)}%
                            </Text>
                          </View>
                          <View style={styles.sliderControl}>
                            <ReaderSlider
                              value={brightnessRatio}
                              onChange={handleBrightnessChange}
                              leftLabel="暗"
                              rightLabel="亮"
                              label="阅读亮度"
                            />
                          </View>
                          <View style={styles.menuRow}>
                            <View style={styles.menuIcon}>
                              <MaterialCommunityIcons
                                name="palette-outline"
                                size={22}
                                color={COLORS.primary}
                              />
                            </View>
                            <View style={styles.menuText}>
                              <Text style={styles.menuLabel}>阅读颜色</Text>
                              <Text style={styles.menuDescription}>调整背景冷暖色调</Text>
                            </View>
                            <Text style={styles.menuValue}>{readerToneLabel}</Text>
                          </View>
                          <View style={styles.sliderControl}>
                            <ReaderSlider
                              value={readerTone}
                              onChange={setReaderTone}
                              leftLabel="冷"
                              rightLabel="暖"
                              label="阅读颜色"
                            />
                          </View>
                          <Pressable
                            onPress={() => {
                              setAutoPlay((value) => !value);
                              closeMenu();
                            }}
                            accessibilityRole="button"
                            accessibilityLabel="切换自动播放下一页"
                            style={({ pressed }) => [
                              styles.menuRow,
                              pressed && styles.rowPressed,
                            ]}
                          >
                            <View style={styles.menuIcon}>
                              <MaterialCommunityIcons
                                name={autoPlay ? 'stop-circle-outline' : 'play-circle-outline'}
                                size={22}
                                color={COLORS.primary}
                              />
                            </View>
                            <View style={styles.menuText}>
                              <Text style={styles.menuLabel}>自动播放下一页</Text>
                              <Text style={styles.menuDescription}>
                                开启后每 {autoPlaySeconds} 秒自动翻页
                              </Text>
                            </View>
                            <Text style={styles.menuValue}>{autoPlay ? '已开启' : '未开启'}</Text>
                          </Pressable>
                          <View style={styles.sliderControl}>
                            <ReaderSlider
                              value={autoPlaySpeedRatio}
                              onChange={handleAutoPlaySpeedChange}
                              leftLabel="慢"
                              rightLabel="快"
                              label="自动播放速度"
                            />
                          </View>
                          <Pressable
                            onPress={() => setMenuMode('chapters')}
                            accessibilityRole="button"
                            accessibilityLabel="查看章节目录"
                            style={({ pressed }) => [
                              styles.menuRow,
                              pressed && styles.rowPressed,
                            ]}
                          >
                            <View style={styles.menuIcon}>
                              <MaterialCommunityIcons
                                name="format-list-bulleted"
                                size={22}
                                color={COLORS.primary}
                              />
                            </View>
                            <View style={styles.menuText}>
                              <Text style={styles.menuLabel}>查看章节目录</Text>
                              <Text style={styles.menuDescription}>跳到指定章节</Text>
                            </View>
                            <Text style={styles.menuValue}>{chapters.length} 章</Text>
                          </Pressable>
                        </ScrollView>
                      </>
                    )}
                  </Card.Content>
                </Card>
              </View>
            </View>
          </Modal>
        </View>
      )}
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PAPER_BACKGROUND,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: PAPER_BACKGROUND,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 18,
    color: '#64748b',
    textAlign: 'center',
  },
  topMeta: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 12,
  },
  bookLabel: {
    color: '#b45309',
    marginBottom: 8,
  },
  chapterTitle: {
    color: '#1f2937',
    fontWeight: '700',
    lineHeight: 30,
  },
  chapterMeta: {
    marginTop: 6,
    color: '#94a3b8',
  },
  body: {
    flex: 1,
  },
  pageList: {
    flex: 1,
  },
  gestureLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
  },
  brightnessOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 4,
    backgroundColor: '#000000',
  },
  page: {
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 8,
  },
  contentLoader: {
    marginTop: 80,
  },
  contentError: {
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 32,
  },
  emptyText: {
    marginTop: 80,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  text: {
    color: '#1f2937',
    fontSize: 18,
    lineHeight: PAGE_LINE_HEIGHT,
  },
  bottomBar: {
    paddingHorizontal: 22,
    paddingTop: 8,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  navButton: {
    flex: 1,
  },
  navIndex: {
    minWidth: 86,
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
  },
  rewardHint: {
    marginTop: 10,
    marginBottom: 2,
    textAlign: 'center',
    color: '#b45309',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetWrap: {
    paddingHorizontal: 16,
  },
  menuSheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  sheetHeaderText: {
    flex: 1,
  },
  sheetTitle: {
    color: COLORS.text,
    fontWeight: '800',
  },
  sheetBookTitle: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  sheetChapterTitle: {
    marginTop: 2,
    color: '#b45309',
  },
  sheetClose: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  rowPressed: {
    opacity: 0.65,
  },
  menuIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#eef2ff',
  },
  menuText: {
    flex: 1,
  },
  menuLabel: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  menuDescription: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  menuValue: {
    marginLeft: 8,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sliderControl: {
    marginTop: -4,
    paddingLeft: 50,
    paddingRight: 10,
    paddingBottom: 6,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sliderLabel: {
    width: 16,
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  slider: {
    flex: 1,
    height: 32,
    justifyContent: 'center',
  },
  sliderTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  sliderFill: {
    position: 'absolute',
    left: 0,
    top: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  sliderThumb: {
    position: 'absolute',
    top: 5,
    width: SLIDER_THUMB_SIZE,
    height: SLIDER_THUMB_SIZE,
    borderRadius: SLIDER_THUMB_SIZE / 2,
    borderWidth: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  chapterRow: {
    height: CHAPTER_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  chapterRowActive: {
    backgroundColor: '#eef2ff',
  },
  chapterNumber: {
    width: 26,
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'right',
  },
  chapterRowTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
  },
  chapterTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  chapterCurrent: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
});
