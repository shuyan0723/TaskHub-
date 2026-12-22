import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { booksApi } from '@/api/books';
import { shelfApi } from '@/api/shelf';
import { useReadingReward } from '@/hooks/useReadingReward';
import { COLORS } from '@/theme';
import type { Book, ChapterContent, ChapterSummary } from '@/types/book';
import { getErrorMessage } from '@/utils/error';

const PAPER_BACKGROUND = '#fbf7ee';

export default function ReaderScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const bookId = Number(params.id);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const contentRequestRef = useRef(0);

  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [chapterIndex, setChapterIndex] = useState(0);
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
    setContentLoading(true);
    setError(null);
    booksApi
      .chapter(bookId, chapter.id)
      .then((data) => {
        if (requestId !== contentRequestRef.current) {
          return;
        }
        setContent(data);
        void shelfApi.saveProgress(bookId, chapter.id).catch(() => undefined);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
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

  useReadingReward(Boolean(content) && !contentLoading && !loading && !error);

  const hasPrev = chapterIndex > 0;
  const hasNext = chapterIndex < chapters.length - 1;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '阅读',
          headerStyle: { backgroundColor: PAPER_BACKGROUND },
          headerTintColor: '#1f2937',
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
        <ScrollView
          ref={scrollRef}
          style={styles.screen}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        >
          <Text variant="labelLarge" style={styles.bookLabel} numberOfLines={1}>
            {book?.title ?? ''}
          </Text>
          <Text variant="titleLarge" style={styles.chapterTitle}>
            {content?.title ?? chapters[chapterIndex]?.title ?? '正文'}
          </Text>
          <Text variant="labelSmall" style={styles.chapterMeta}>
            第 {chapterIndex + 1} / {chapters.length} 章
          </Text>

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
          ) : (
            <Text style={styles.text}>{content?.content ?? ''}</Text>
          )}

          <View style={styles.navRow}>
            <Button
              mode="outlined"
              disabled={!hasPrev || contentLoading}
              onPress={() => setChapterIndex((index) => Math.max(0, index - 1))}
              style={styles.navButton}
            >
              上一章
            </Button>
            <Text style={styles.navIndex}>
              {chapterIndex + 1} / {chapters.length}
            </Text>
            <Button
              mode="outlined"
              disabled={!hasNext || contentLoading}
              onPress={() => setChapterIndex((index) => Math.min(chapters.length - 1, index + 1))}
              style={styles.navButton}
            >
              下一章
            </Button>
          </View>

          <Text style={styles.rewardHint}>阅读中，金币会自动累计</Text>
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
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
  content: {
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  bookLabel: {
    color: '#b45309',
    marginBottom: 10,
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
  contentLoader: {
    marginTop: 80,
  },
  contentError: {
    alignItems: 'center',
    marginTop: 80,
  },
  text: {
    marginTop: 18,
    color: '#1f2937',
    fontSize: 18,
    lineHeight: 31,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    gap: 8,
  },
  navButton: {
    flex: 1,
  },
  navIndex: {
    color: '#64748b',
    fontSize: 13,
  },
  rewardHint: {
    marginTop: 18,
    textAlign: 'center',
    color: '#b45309',
    fontSize: 12,
  },
});
