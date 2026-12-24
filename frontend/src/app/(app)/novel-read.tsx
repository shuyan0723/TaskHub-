import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { novelsApi } from '@/api/novels';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import {
  CHAPTER_STATUS_LABELS,
  formatNovelNumber,
  type ChapterDetail,
  type NovelDetail,
} from '@/types/novel';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function NovelReadScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const params = useLocalSearchParams();
  const rawNovelId = Array.isArray(params.novelId) ? params.novelId[0] : params.novelId;
  const rawChapterId = Array.isArray(params.chapterId) ? params.chapterId[0] : params.chapterId;
  const novelId = Number(rawNovelId);
  const initialChapterId = rawChapterId ? Number(rawChapterId) : null;
  const [detail, setDetail] = useState<NovelDetail | null>(null);
  const [chapter, setChapter] = useState<ChapterDetail | null>(null);
  const [currentChapterId, setCurrentChapterId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [chapterLoading, setChapterLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!Number.isFinite(novelId) || novelId <= 0) {
        setLoading(false);
        setError('小说不存在');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const novelDetail = await novelsApi.detail(novelId);
        if (!active) {
          return;
        }
        setDetail(novelDetail);
        const chapters = novelDetail.chapters;
        const requested = initialChapterId && chapters.some((item) => item.id === initialChapterId)
          ? initialChapterId
          : null;
        const targetId = requested ?? chapters[0]?.id ?? null;
        setCurrentChapterId(targetId);
        if (targetId) {
          const data = await novelsApi.chapter(novelId, targetId);
          if (active) {
            setChapter(data);
          }
        } else {
          setChapter(null);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, '加载章节失败'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [novelId, initialChapterId]);

  async function openChapter(chapterId: number) {
    if (chapterLoading) {
      return;
    }
    setChapterLoading(true);
    try {
      const data = await novelsApi.chapter(novelId, chapterId);
      setChapter(data);
      setCurrentChapterId(chapterId);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } catch (err) {
      showMessage('章节加载失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setChapterLoading(false);
    }
  }

  const chapters = detail?.chapters ?? [];
  const currentIndex = chapters.findIndex((item) => item.id === currentChapterId);
  const previousChapter = currentIndex > 0 ? chapters[currentIndex - 1] : null;
  const nextChapter =
    currentIndex >= 0 && currentIndex < chapters.length - 1
      ? chapters[currentIndex + 1]
      : null;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: detail?.novel.title || '阅读',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : error ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">章节加载失败</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Button mode="contained" onPress={() => router.back()}>
              返回
            </Button>
          </View>
        ) : !detail ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">小说不存在</Text>
          </View>
        ) : chapters.length === 0 || !chapter ? (
          <View style={styles.stateBox}>
            <MaterialCommunityIcons
              name="book-open-page-variant-outline"
              size={38}
              color={COLORS.textMuted}
            />
            <Text variant="titleMedium" style={styles.emptyTitle}>
              还没有可以阅读的章节
            </Text>
            <Text style={styles.stateText}>
              {detail.novel.ownedByMe
                ? '先去写一章吧，写完并发布后就能在这里预览。'
                : '作者还没有发布任何章节，过段时间再来看看吧。'}
            </Text>
            {detail.novel.ownedByMe ? (
              <Button
                mode="contained"
                onPress={() => router.push(`/novel-chapter?novelId=${novelId}`)}
              >
                写新章节
              </Button>
            ) : (
              <Button mode="outlined" onPress={() => router.back()}>
                返回
              </Button>
            )}
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 32 },
            ]}
          >
            <Card style={styles.chapterCard} mode="outlined">
              <Card.Content style={styles.chapterContent}>
                <Text style={styles.chapterIndex}>
                  第 {chapter.chapterIndex + 1} 章
                </Text>
                <Text variant="titleLarge" style={styles.chapterTitle}>
                  {chapter.title}
                </Text>
                <Text style={styles.chapterMeta}>
                  {detail.novel.authorName} · {formatNovelNumber(chapter.wordCount)} 字
                  {detail.novel.ownedByMe ? ` · ${CHAPTER_STATUS_LABELS[chapter.status]}` : ''}
                </Text>
                <View style={styles.divider} />
                <Text style={styles.bodyText} selectable>
                  {chapter.content || '这一章还没有正文。'}
                </Text>
              </Card.Content>
            </Card>

            <View style={styles.navRow}>
              <Button
                mode="outlined"
                icon="chevron-left"
                disabled={!previousChapter || chapterLoading}
                onPress={() => {
                  if (previousChapter) {
                    void openChapter(previousChapter.id);
                  }
                }}
                style={styles.navButton}
              >
                上一章
              </Button>
              <View style={styles.chapterCounter}>
                {chapterLoading ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Text style={styles.chapterCounterText}>
                    {currentIndex + 1} / {chapters.length}
                  </Text>
                )}
              </View>
              <Button
                mode="contained"
                icon="chevron-right"
                contentStyle={styles.nextButtonContent}
                disabled={!nextChapter || chapterLoading}
                onPress={() => {
                  if (nextChapter) {
                    void openChapter(nextChapter.id);
                  }
                }}
                style={styles.navButton}
              >
                下一章
              </Button>
            </View>
          </ScrollView>
        )}
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  loader: {
    marginTop: 80,
  },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  stateText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyTitle: {
    marginTop: 12,
  },
  chapterCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  chapterContent: {
    paddingVertical: 18,
  },
  chapterIndex: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  chapterTitle: {
    marginTop: 6,
    color: COLORS.text,
    fontWeight: '800',
    lineHeight: 28,
  },
  chapterMeta: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: 16,
    backgroundColor: COLORS.border,
  },
  bodyText: {
    color: COLORS.text,
    fontSize: 16,
    lineHeight: 28,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  navButton: {
    flex: 1,
  },
  nextButtonContent: {
    flexDirection: 'row-reverse',
  },
  chapterCounter: {
    minWidth: 54,
    alignItems: 'center',
  },
  chapterCounterText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
