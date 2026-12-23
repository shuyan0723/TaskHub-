import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  PanResponder,
  Pressable,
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
const PAGE_LINE_HEIGHT = 31;
const AUTO_PLAY_MIN_SECONDS = 3;
const AUTO_PLAY_MAX_SECONDS = 17;
const DEFAULT_AUTO_PLAY_SECONDS = 10;
const SPEED_THUMB_SIZE = 22;
const CHAPTER_ROW_HEIGHT = 52;

export default function ReaderScreen() {
  const styles = useThemedStyles(baseStyles);
  const { isDark, toggleMode } = useColorMode();
  const paperBackground = isDark ? '#18181b' : PAPER_BACKGROUND;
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
  const [speedSliderWidth, setSpeedSliderWidth] = useState(0);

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
    isChinese ? 14 : 24,
    Math.floor((width - 44) / (isChinese ? 18 : 9.2)),
  );
  const linesPerPage = Math.max(12, Math.floor((height - 320) / PAGE_LINE_HEIGHT));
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
  const sheetListHeight = Math.max(220, Math.min(height * 0.55, 460));
  const autoPlaySpeedRatio =
    (AUTO_PLAY_MAX_SECONDS - autoPlaySeconds) / (AUTO_PLAY_MAX_SECONDS - AUTO_PLAY_MIN_SECONDS);
  const speedSliderUsableWidth = Math.max(1, speedSliderWidth - SPEED_THUMB_SIZE);
  const speedThumbLeft = autoPlaySpeedRatio * speedSliderUsableWidth;
  const speedFillWidth = speedThumbLeft + SPEED_THUMB_SIZE / 2;

  const updateAutoPlaySpeed = useCallback((locationX: number) => {
    if (speedSliderWidth <= 0) {
      return;
    }
    const usableWidth = Math.max(1, speedSliderWidth - SPEED_THUMB_SIZE);
    const ratio = Math.max(
      0,
      Math.min(1, (locationX - SPEED_THUMB_SIZE / 2) / usableWidth),
    );
    const seconds = Math.round(
      AUTO_PLAY_MAX_SECONDS - ratio * (AUTO_PLAY_MAX_SECONDS - AUTO_PLAY_MIN_SECONDS),
    );
    setAutoPlaySeconds(seconds);
  }, [speedSliderWidth]);

  const speedSliderPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => updateAutoPlaySpeed(event.nativeEvent.locationX),
        onPanResponderMove: (event) => updateAutoPlaySpeed(event.nativeEvent.locationX),
        onPanResponderTerminationRequest: () => false,
      }),
    [updateAutoPlaySpeed],
  );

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
          headerStyle: { backgroundColor: paperBackground },
          headerTintColor: isDark ? '#f8fafc' : '#1f2937',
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
        <View style={styles.screen}>
          <View style={styles.topMeta}>
            <Text variant="labelLarge" style={styles.bookLabel} numberOfLines={1}>
              {book?.title ?? ''}
            </Text>
            <Text variant="titleLarge" style={styles.chapterTitle}>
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
                      <Text style={styles.text}>{item}</Text>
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
                        <View style={styles.speedControl}>
                          <View style={styles.speedSliderRow}>
                            <Text style={styles.speedSliderLabel}>慢</Text>
                            <View
                              style={styles.speedSlider}
                              onLayout={(event) => setSpeedSliderWidth(event.nativeEvent.layout.width)}
                              {...speedSliderPanResponder.panHandlers}
                            >
                              <View pointerEvents="none" style={styles.speedTrack} />
                              <View
                                pointerEvents="none"
                                style={[styles.speedFill, { width: speedFillWidth }]}
                              />
                              <View
                                pointerEvents="none"
                                style={[
                                  styles.speedThumb,
                                  {
                                    left: speedThumbLeft,
                                    backgroundColor: '#ffffff',
                                    borderColor: COLORS.primary,
                                  },
                                ]}
                              />
                            </View>
                            <Text style={styles.speedSliderLabel}>快</Text>
                          </View>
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
  speedControl: {
    marginTop: -4,
    paddingLeft: 50,
    paddingRight: 10,
    paddingBottom: 6,
  },
  speedSliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  speedSliderLabel: {
    width: 16,
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  speedSlider: {
    flex: 1,
    height: 32,
    justifyContent: 'center',
  },
  speedTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  speedFill: {
    position: 'absolute',
    left: 0,
    top: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  speedThumb: {
    position: 'absolute',
    top: 5,
    width: SPEED_THUMB_SIZE,
    height: SPEED_THUMB_SIZE,
    borderRadius: SPEED_THUMB_SIZE / 2,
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
