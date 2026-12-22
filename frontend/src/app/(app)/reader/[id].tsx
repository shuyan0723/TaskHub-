import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWindowDimensions } from 'react-native';

import { booksApi } from '@/api/books';
import { shelfApi } from '@/api/shelf';
import { useReadingReward } from '@/hooks/useReadingReward';
import { COLORS } from '@/theme';
import { useColorMode } from '@/themeMode';
import { useThemedStyles } from '@/themedStyles';
import type { Book, ChapterContent, ChapterSummary } from '@/types/book';
import { getErrorMessage } from '@/utils/error';
import { paginateText } from '@/utils/paginateText';

const PAPER_BACKGROUND = '#fbf7ee';
const PAGE_LINE_HEIGHT = 31;

export default function ReaderScreen() {
  const styles = useThemedStyles(baseStyles);
  const { isDark } = useColorMode();
  const paperBackground = isDark ? '#18181b' : PAPER_BACKGROUND;
  const params = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const bookId = Number(params.id);
  const contentRequestRef = useRef(0);
  const pageListRef = useRef<FlatList<string>>(null);
  const pendingPageRef = useRef<number | 'last' | null>(null);
  const suppressPageScrollRef = useRef(false);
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
    suppressPageScrollRef.current = true;
    requestAnimationFrame(() => {
      pageListRef.current?.scrollToIndex({ index: target, animated: false });
      setTimeout(() => {
        suppressPageScrollRef.current = false;
      }, 350);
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

  function handlePageScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (suppressPageScrollRef.current) {
      return;
    }
    const nextPage = Math.round(event.nativeEvent.contentOffset.x / Math.max(1, width));
    const clamped = Math.max(0, Math.min(nextPage, Math.max(0, pages.length - 1)));
    if (clamped !== pageIndex) {
      setPageIndex(clamped);
    }
  }

  function scrollToPage(index: number) {
    suppressPageScrollRef.current = true;
    setPageIndex(index);
    pageListRef.current?.scrollToIndex({ index, animated: true });
    setTimeout(() => {
      suppressPageScrollRef.current = false;
    }, 350);
  }

  function changeChapter(delta: number, targetPage: number | 'last') {
    if (contentLoading) {
      return;
    }
    setPageIndex(0);
    pendingPageRef.current = targetPage;
    setChapterIndex((index) => Math.max(0, Math.min(chapters.length - 1, index + delta)));
  }

  function handlePrevPage() {
    if (pageIndex > 0) {
      scrollToPage(pageIndex - 1);
    } else if (chapterIndex > 0) {
      changeChapter(-1, 'last');
    }
  }

  function handleNextPage() {
    if (pageIndex < pages.length - 1) {
      scrollToPage(pageIndex + 1);
    } else if (chapterIndex < chapters.length - 1) {
      changeChapter(1, 0);
    }
  }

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
              {content?.title ?? chapters[chapterIndex]?.title ?? '正文'}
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
                bounces={false}
                showsHorizontalScrollIndicator={false}
                onScroll={handlePageScroll}
                scrollEventThrottle={16}
                onScrollBeginDrag={() => {
                  suppressPageScrollRef.current = false;
                }}
                onMomentumScrollEnd={() => {
                  suppressPageScrollRef.current = false;
                }}
                getItemLayout={(_, index) => ({
                  length: width,
                  offset: width * index,
                  index,
                })}
                initialNumToRender={1}
                windowSize={3}
                style={styles.pageList}
              />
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
            <Text style={styles.rewardHint}>左右滑动翻页 · 阅读中金币会自动累计</Text>
          </View>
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
});
