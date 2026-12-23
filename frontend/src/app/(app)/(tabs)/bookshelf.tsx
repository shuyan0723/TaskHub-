import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, Chip, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { shelfApi } from '@/api/shelf';
import { BookCover } from '@/components/BookCover';
import { BookRecommendations } from '@/components/BookRecommendations';
import { PostFab } from '@/components/PostFab';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { ShelfItem, ShelfStatus } from '@/types/shelf';
import { SHELF_STATUS_LABELS } from '@/types/shelf';
import { confirmAction, showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

type Filter = 'ALL' | ShelfStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: '全部' },
  { key: 'READING', label: '在读' },
  { key: 'WANT_TO_READ', label: '想读' },
  { key: 'FINISHED', label: '已读' },
];

export default function BookshelfScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ShelfItem[]>([]);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    setError(null);
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    try {
      const data = await shelfApi.list();
      setItems(data);
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载书架失败'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(loadedOnce.current ? 'silent' : 'initial');
    }, [load]),
  );

  const filtered = useMemo(
    () => (filter === 'ALL' ? items : items.filter((item) => item.status === filter)),
    [filter, items],
  );

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { ALL: items.length, READING: 0, WANT_TO_READ: 0, FINISHED: 0 };
    for (const item of items) {
      result[item.status] += 1;
    }
    return result;
  }, [items]);

  function handleRemove(item: ShelfItem) {
    confirmAction('移出书架', `确定把《${item.book.title}》移出书架吗？`, '移出', async () => {
      try {
        await shelfApi.remove(item.book.id);
        setItems((previous) => previous.filter((entry) => entry.book.id !== item.book.id));
      } catch (err) {
        showMessage('移出失败', getErrorMessage(err, '请稍后再试'));
      }
    });
  }

  const empty = items.length === 0;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 22 }]}>
        <View>
          <Text variant="headlineMedium" style={styles.title}>
            书架
          </Text>
          <Text variant="bodySmall" style={styles.subtitle}>
            想读、在读和已读，都在这里
          </Text>
        </View>
        <Text style={styles.total}>共 {items.length} 本</Text>
      </View>

      <View style={styles.filterBar}>
        {FILTERS.map((item) => {
          const active = item.key === filter;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text style={[styles.filterLabel, active && styles.filterLabelActive]}>
                {item.label} {counts[item.key] > 0 ? counts[item.key] : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading && items.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书架加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>{error}</Text>
          <Button
            mode="contained"
            onPress={() => {
              void load('initial');
            }}
          >
            重试
          </Button>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 88 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void load('refresh');
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}
          {empty ? (
            <View style={styles.emptyBox}>
              <Text variant="titleMedium">书架还是空的</Text>
              <Text variant="bodySmall" style={styles.errorText}>
                去首页找一本想读的书，点“加入书架”就会出现在这里。
              </Text>
              <Button
                mode="contained"
                icon="book-open-page-variant-outline"
                onPress={() => router.push('/')}
              >
                去首页找书
              </Button>
            </View>
          ) : filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text variant="titleMedium">这个状态下还没有书</Text>
              <Text variant="bodySmall" style={styles.errorText}>
                换一个筛选，或者去首页继续找书。
              </Text>
            </View>
          ) : (
            filtered.map((item) => {
            const progressLabel =
              item.chapterIndex == null
                ? '还没有阅读进度'
                : `读到第 ${item.chapterIndex + 1} 章${item.chapterTitle ? ` · ${item.chapterTitle}` : ''}`;
            return (
              <Card key={item.book.id} style={styles.card} mode="outlined">
                <Card.Content style={styles.cardContent}>
                  <Pressable onPress={() => router.push(`/book/${item.book.id}`)}>
                    <BookCover book={item.book} width={68} height={100} radius={10} compact />
                  </Pressable>
                  <View style={styles.info}>
                    <Pressable onPress={() => router.push(`/book/${item.book.id}`)}>
                      <Text variant="titleSmall" style={styles.bookTitle} numberOfLines={2}>
                        {item.book.title}
                      </Text>
                      <Text variant="bodySmall" style={styles.authors} numberOfLines={1}>
                        {item.book.authors.join(' · ') || '未知作者'}
                      </Text>
                    </Pressable>
                    <View style={styles.metaRow}>
                      <Chip compact style={styles.statusChip}>
                        {SHELF_STATUS_LABELS[item.status]}
                      </Chip>
                      <Text variant="labelSmall" style={styles.progressLabel} numberOfLines={1}>
                        {progressLabel}
                      </Text>
                    </View>
                    <View style={styles.actions}>
                      <Button
                        compact
                        mode="contained"
                        icon="book-open-page-variant-outline"
                        onPress={() => router.push(`/reader/${item.book.id}`)}
                        style={styles.readButton}
                      >
                        继续阅读
                      </Button>
                      <Button
                        compact
                        mode="text"
                        onPress={() => handleRemove(item)}
                      >
                        移出
                      </Button>
                    </View>
                  </View>
                </Card.Content>
              </Card>
            );
            })
          )}
          <BookRecommendations />
        </ScrollView>
      )}
      <PostFab />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  total: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  filterPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filterPillActive: {
    backgroundColor: '#dbeafe',
    borderColor: COLORS.primary,
  },
  filterLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  filterLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 14,
  },
  errorBanner: {
    marginBottom: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  errorBannerText: {
    color: COLORS.danger,
    fontSize: 12,
  },
  card: {
    marginBottom: 10,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  cardContent: {
    flexDirection: 'row',
    gap: 12,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  bookTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  authors: {
    marginTop: 3,
    color: COLORS.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  statusChip: {
    backgroundColor: '#eef2ff',
  },
  progressLabel: {
    flex: 1,
    color: COLORS.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  readButton: {
    flexShrink: 1,
  },
});
