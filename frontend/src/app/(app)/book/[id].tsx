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
import { SHELF_STATUS_LABELS } from '@/types/shelf';
import { translateBookTag } from '@/utils/bookTags';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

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
  const descriptionScrollHeight = Math.max(180, Math.min(height * 0.48, 420));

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
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error || !book ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书籍加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {error ?? '书籍不存在'}
          </Text>
          <Button
            mode="contained"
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
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        >
          <BookCover book={book} height={260} radius={22} />

          <Text variant="headlineSmall" style={styles.title}>
            {book.title}
          </Text>
          <Text variant="bodyMedium" style={styles.authors}>
            {book.authors.join(' · ') || '未知作者'}
          </Text>

          <View style={styles.metaRow}>
            <Chip compact style={styles.metaChip}>
              {book.language?.toLowerCase().startsWith('zh')
                ? '中文'
                : (book.language?.toUpperCase() ?? '—')}
            </Chip>
            <Chip compact style={styles.metaChip}>
              {book.wordCount ? `${book.wordCount.toLocaleString()} 字` : '字数未知'}
            </Chip>
            <Chip compact style={styles.metaChip}>
              {book.chapterCount} 章
            </Chip>
          </View>

          {displayTags.length > 0 ? (
            <View style={styles.tags}>
              {displayTags.map((tag) => (
                <View key={tag} style={styles.tagPill}>
                  <Text variant="labelSmall" style={styles.tagLabel} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <View style={styles.descriptionHeader}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  简介
                </Text>
                <Pressable
                  onPress={() => setDescriptionVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="查看完整简介"
                  style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
                >
                  <Text style={styles.moreText}>更多</Text>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={COLORS.primary} />
                </Pressable>
              </View>
              <Text
                variant="bodyMedium"
                style={styles.description}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {book.description || '这本书暂时没有简介。'}
              </Text>
            </Card.Content>
          </Card>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <View style={styles.shelfHeader}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  书架状态
                </Text>
                <Text variant="labelSmall" style={styles.shelfStatusText}>
                  {shelfItem ? SHELF_STATUS_LABELS[shelfItem.status] : '未加入书架'}
                </Text>
              </View>
              <View style={styles.shelfStatusRow}>
                {(['WANT_TO_READ', 'READING', 'FINISHED'] as ShelfStatus[]).map((status) => (
                  <Chip
                    key={status}
                    compact
                    selected={shelfItem?.status === status}
                    disabled={changingShelf}
                    onPress={() => {
                      void handleShelfStatus(status);
                    }}
                    style={[styles.shelfChip, shelfItem?.status === status && styles.shelfChipActive]}
                  >
                    {SHELF_STATUS_LABELS[status]}
                  </Chip>
                ))}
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

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                开始阅读
              </Text>
              <Text variant="bodySmall" style={styles.hint}>
                阅读时自动累计金币，并自动保存当前阅读章节。
              </Text>
              <Button
                mode="contained"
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
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  title: {
    marginTop: 20,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 32,
  },
  authors: {
    marginTop: 8,
    color: COLORS.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  metaChip: {
    backgroundColor: '#ffffff',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#eef2ff',
  },
  tagLabel: {
    color: '#4338ca',
  },
  card: {
    marginTop: 18,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  description: {
    color: '#475569',
    lineHeight: 23,
  },
  descriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingLeft: 8,
  },
  moreText: {
    color: COLORS.primary,
    fontSize: 13,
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
    color: COLORS.textMuted,
    lineHeight: 21,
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
    gap: 8,
    marginTop: 8,
  },
  shelfChip: {
    backgroundColor: '#f8fafc',
  },
  shelfChipActive: {
    backgroundColor: '#dbeafe',
  },
  shelfHint: {
    marginTop: 10,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  removeShelfButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  readButton: {
    marginTop: 16,
  },
});
