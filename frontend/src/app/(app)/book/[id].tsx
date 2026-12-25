import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Chip, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { booksApi } from '@/api/books';
import { shelfApi } from '@/api/shelf';
import { BookCover } from '@/components/BookCover';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { Book } from '@/types/book';
import type { ReadingProgress, ShelfItem, ShelfStatus } from '@/types/shelf';
import { translateBookTag } from '@/utils/bookTags';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

const DETAIL_HEADER_BG = '#dbeafe';
const DETAIL_HEADER_TEXT = '#1e3a8a';
const DETAIL_ACTION_BG = '#93c5fd';
const DETAIL_ACTION_TEXT = '#1e3a8a';
const DETAIL_ACCENT = '#3b82f6';

export default function BookDetailScreen() {
  const styles = useThemedStyles(baseStyles);
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const bookId = Number(params.id);

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shelfItem, setShelfItem] = useState<ShelfItem | null>(null);
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  const [changingShelf, setChangingShelf] = useState(false);
  const [descriptionVisible, setDescriptionVisible] = useState(false);
  const isCollected =
    shelfItem?.status === 'WANT_TO_READ' || shelfItem?.status === 'READING';
  const isFinished = shelfItem?.status === 'FINISHED';
  const shelfStatusLabel = !shelfItem ? '未收藏' : isFinished ? '已读' : '已收藏';
  const descriptionScrollHeight = Math.max(180, Math.min(height * 0.48, 420));
  const coverHeight = Math.max(170, Math.min(220, height * 0.26));

  const displayTags = useMemo(() => {
    if (!book) {
      return [];
    }
    return Array.from(
      new Set(
        book.tags
          .map((tag) => translateBookTag(tag))
          .filter((tag): tag is string => tag !== null),
      ),
    ).slice(0, 3);
  }, [book]);

  const metaItems = useMemo(() => {
    if (!book) {
      return [];
    }
    return [
      book.language?.toLowerCase().startsWith('zh')
        ? '中文'
        : (book.language?.toUpperCase() ?? '—'),
      book.wordCount ? `${book.wordCount.toLocaleString()} 字` : '字数未知',
      `${book.chapterCount} 章`,
    ];
  }, [book]);

  const load = useCallback(async () => {
    if (!Number.isInteger(bookId) || bookId <= 0) {
      setError('无效的书籍 ID');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [bookData, shelfData, progressData] = await Promise.all([
        booksApi.getById(bookId),
        shelfApi.getItem(bookId).catch(() => null),
        shelfApi.getProgress(bookId).catch(() => null),
      ]);
      setBook(bookData);
      setShelfItem(shelfData);
      setProgress(progressData);
    } catch (err) {
      setError(getErrorMessage(err, '加载书籍详情失败'));
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  async function handleShelfStatus(status: ShelfStatus) {
    if (changingShelf) {
      return;
    }
    setChangingShelf(true);
    try {
      const item = await shelfApi.setStatus(bookId, status);
      setShelfItem(item);
    } catch (err) {
      showMessage('操作失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setChangingShelf(false);
    }
  }

  function handleCollectBook() {
    if (isCollected) {
      return;
    }
    void handleShelfStatus('WANT_TO_READ');
  }

  function handleMarkRead() {
    if (isFinished) {
      return;
    }
    void handleShelfStatus('FINISHED');
  }

  async function handleRemoveShelf() {
    if (changingShelf) {
      return;
    }
    setChangingShelf(true);
    try {
      await shelfApi.remove(bookId);
      setShelfItem(null);
    } catch (err) {
      showMessage('移出失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setChangingShelf(false);
    }
  }

  useEffect(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (!book) {
        return;
      }
      let cancelled = false;
      void Promise.all([
        shelfApi.getItem(bookId),
        shelfApi.getProgress(bookId),
      ])
        .then(([shelfData, progressData]) => {
          if (!cancelled) {
            setShelfItem(shelfData);
            setProgress(progressData);
          }
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
      };
    }, [book, bookId]),
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '书籍详情',
          headerStyle: { backgroundColor: DETAIL_HEADER_BG },
          headerTintColor: DETAIL_HEADER_TEXT,
          headerShadowVisible: false,
        }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={DETAIL_ACCENT} />
        </View>
      ) : error || !book ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书籍加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {error ?? '书籍不存在'}
          </Text>
          <Button
            mode="contained"
            buttonColor={DETAIL_ACTION_BG}
            textColor={DETAIL_ACTION_TEXT}
            onPress={() => {
              void load();
            }}
          >
            重试
          </Button>
        </View>
      ) : (
        <ScrollView
          style={styles.screen}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 12 }]}
        >
          <BookCover book={book} height={coverHeight} radius={18} />

          <Text variant="titleLarge" style={styles.title}>
            {book.title}
          </Text>
          <Text variant="bodySmall" style={styles.authors}>
            {book.authors.join(' · ') || '未知作者'}
          </Text>

          <View style={styles.metaRow}>
            {metaItems.map((item) => (
              <View key={item} style={styles.metaPill}>
                <Text variant="labelSmall" style={styles.metaPillText} numberOfLines={1}>
                  {item}
                </Text>
              </View>
            ))}
            {displayTags.map((tag) => (
              <View key={tag} style={styles.tagPill}>
                <Text variant="labelSmall" style={styles.tagLabel} numberOfLines={1}>
                  {tag}
                </Text>
              </View>
            ))}
          </View>

          <Card style={styles.card} mode="outlined">
            <Card.Content style={[styles.cardContent, styles.descriptionRow]}>
              <Text variant="labelLarge" style={styles.inlineLabel}>
                简介
              </Text>
              <Text
                variant="bodySmall"
                style={styles.description}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {book.description || '这本书暂时没有简介。'}
              </Text>
              <Pressable
                onPress={() => setDescriptionVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="查看完整简介"
                style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
              >
                <Text style={styles.moreText}>更多</Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={DETAIL_ACCENT} />
              </Pressable>
            </Card.Content>
          </Card>

          <Card style={styles.card} mode="outlined">
            <Card.Content style={styles.cardContent}>
              <View style={styles.shelfHeader}>
                <Text variant="titleSmall" style={styles.sectionTitle}>
                  书架状态
                </Text>
                <Text variant="labelSmall" style={styles.shelfStatusText}>
                  {shelfStatusLabel}
                </Text>
              </View>
              <View style={styles.shelfStatusRow}>
                <Chip
                  compact
                  selected={isCollected}
                  disabled={changingShelf}
                  onPress={handleCollectBook}
                  style={[styles.shelfChip, isCollected && styles.shelfChipActive]}
                >
                  收藏
                </Chip>
                <Chip
                  compact
                  selected={isFinished}
                  disabled={changingShelf}
                  onPress={handleMarkRead}
                  style={[styles.shelfChip, isFinished && styles.shelfChipActive]}
                >
                  已读
                </Chip>
              </View>
              {progress ? (
                <Text variant="bodySmall" style={styles.shelfHint}>
                  上次读到：第 {progress.chapterIndex + 1} 章
                  {progress.chapterTitle ? ` · ${progress.chapterTitle}` : ''}
                </Text>
              ) : null}
              {shelfItem ? (
                <Button
                  compact
                  mode="text"
                  onPress={() => {
                    void handleRemoveShelf();
                  }}
                  disabled={changingShelf}
                  style={styles.removeShelfButton}
                >
                  移出书架
                </Button>
              ) : null}
            </Card.Content>
          </Card>

          <Card style={[styles.card, styles.readCard]} mode="outlined">
            <Card.Content style={[styles.cardContent, styles.readRow]}>
              <Text variant="bodySmall" style={styles.hint} numberOfLines={2}>
                阅读时自动累计金币，并自动保存进度。
              </Text>
              <Button
                mode="contained"
                buttonColor={DETAIL_ACTION_BG}
                textColor={DETAIL_ACTION_TEXT}
                icon="book-open-page-variant-outline"
                onPress={() => router.push(`/reader/${book.id}`)}
                style={styles.readButton}
              >
                {progress ? '继续阅读' : '开始阅读'}
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      )}

      {book ? (
        <Modal
          visible={descriptionVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setDescriptionVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setDescriptionVisible(false)}
              accessibilityLabel="关闭简介"
            />
            <View style={[styles.sheetWrap, { paddingBottom: insets.bottom + 16 }]}>
              <Card style={styles.descriptionSheet} mode="elevated">
                <Card.Content>
                  <View style={styles.sheetHeader}>
                    <View style={styles.sheetHeaderText}>
                      <Text variant="titleLarge" style={styles.sheetTitle}>
                        简介
                      </Text>
                      <Text
                        variant="bodySmall"
                        style={styles.sheetBookTitle}
                        numberOfLines={1}
                      >
                        {book.title}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setDescriptionVisible(false)}
                      accessibilityRole="button"
                      accessibilityLabel="关闭简介"
                      style={styles.sheetClose}
                    >
                      <MaterialCommunityIcons name="close" size={24} color={COLORS.textMuted} />
                    </Pressable>
                  </View>
                  <ScrollView
                    style={{ maxHeight: descriptionScrollHeight }}
                    showsVerticalScrollIndicator={false}
                  >
                    <Text style={styles.descriptionFull}>
                      {book.description || '这本书暂时没有简介。'}
                    </Text>
                  </ScrollView>
                </Card.Content>
              </Card>
              <Button
                mode="contained"
                buttonColor={DETAIL_ACTION_BG}
                textColor={DETAIL_ACTION_TEXT}
                icon="book-open-page-variant-outline"
                onPress={() => {
                  setDescriptionVisible(false);
                  router.push(`/reader/${book.id}`);
                }}
                style={styles.sheetReadButton}
                contentStyle={styles.sheetReadButtonContent}
              >
                {progress ? '继续阅读' : '开始阅读'}
              </Button>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: COLORS.background,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  title: {
    marginTop: 14,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 28,
  },
  authors: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  metaPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metaPillText: {
    color: '#475569',
    fontSize: 12,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#eef2ff',
  },
  tagLabel: {
    color: '#4338ca',
    fontSize: 12,
  },
  card: {
    marginTop: 10,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 14,
  },
  cardContent: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  description: {
    flex: 1,
    color: '#475569',
    lineHeight: 19,
  },
  descriptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineLabel: {
    color: COLORS.text,
    fontWeight: '700',
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  moreText: {
    color: DETAIL_ACCENT,
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetWrap: {
    paddingHorizontal: 16,
  },
  descriptionSheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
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
  sheetClose: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  descriptionFull: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 25,
  },
  sheetReadButton: {
    marginTop: 12,
    borderRadius: 14,
  },
  sheetReadButtonContent: {
    paddingVertical: 6,
  },
  hint: {
    flex: 1,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  shelfHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shelfStatusText: {
    color: COLORS.textMuted,
  },
  shelfStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  shelfChip: {
    backgroundColor: '#f8fafc',
  },
  shelfChipActive: {
    backgroundColor: '#dbeafe',
  },
  shelfHint: {
    marginTop: 6,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  removeShelfButton: {
    alignSelf: 'flex-start',
    marginTop: 0,
  },
  readCard: {
    marginTop: 'auto',
  },
  readRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  readButton: {
    borderRadius: 12,
  },
});
