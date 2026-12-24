import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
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
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [statusTarget, setStatusTarget] = useState<ShelfItem | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const loadedOnce = useRef(false);
  const requestSeq = useRef(0);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    const seq = ++requestSeq.current;
    setError(null);
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    try {
      const data = await shelfApi.list();
      if (seq !== requestSeq.current) {
        return;
      }
      setItems(data);
      loadedOnce.current = true;
    } catch (err) {
      if (seq === requestSeq.current) {
        setError(getErrorMessage(err, '加载书架失败'));
      }
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const invalidatePendingLoad = useCallback(() => {
    requestSeq.current += 1;
    setLoading(false);
    setRefreshing(false);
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

  function handleRemove(item: ShelfItem) {
    if (removingId != null) {
      return;
    }
    confirmAction('移出书架', `确定把《${item.book.title}》移出书架吗？`, '移出', async () => {
      setRemovingId(item.book.id);
      try {
        await shelfApi.remove(item.book.id);
        invalidatePendingLoad();
        setItems((previous) => previous.filter((entry) => entry.book.id !== item.book.id));
        showMessage('已移出书架', `《${item.book.title}》已移出书架`);
      } catch (err) {
        showMessage('移出失败', getErrorMessage(err, '请稍后再试'));
      } finally {
        setRemovingId(null);
      }
    });
  }

  async function handleStatusSelect(status: ShelfStatus) {
    const target = statusTarget;
    if (!target || statusSaving) {
      return;
    }
    if (target.status === status) {
      setStatusTarget(null);
      return;
    }
    setStatusSaving(true);
    try {
      const updated = await shelfApi.setStatus(target.book.id, status);
      invalidatePendingLoad();
      setItems((previous) => [
        updated,
        ...previous.filter((entry) => entry.book.id !== target.book.id),
      ]);
      setStatusTarget(null);
      showMessage('已更新阅读状态', `《${target.book.title}》已改为${SHELF_STATUS_LABELS[status]}`);
    } catch (err) {
      showMessage('修改失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setStatusSaving(false);
    }
  }

  function closeStatusModal() {
    if (statusSaving) {
      return;
    }
    setStatusTarget(null);
  }

  function handleFilterChange(next: Filter) {
    if (next === filter) {
      return;
    }
    setFilter(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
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
              onPress={() => handleFilterChange(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={[styles.filterLabel, active && styles.filterLabelActive]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          key="circle"
          onPress={() => router.push('/circle')}
          accessibilityRole="button"
          accessibilityLabel="进入圈子"
          style={styles.filterPill}
        >
          <Text style={styles.filterLabel} numberOfLines={1}>
            圈子
          </Text>
        </Pressable>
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
          ref={scrollRef}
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
              <Button mode="outlined" onPress={() => handleFilterChange('ALL')}>
                查看全部
              </Button>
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
                  <Pressable
                    onPress={() => router.push(`/book/${item.book.id}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`查看《${item.book.title}》详情`}
                  >
                    <BookCover book={item.book} width={68} height={100} radius={10} compact />
                  </Pressable>
                  <View style={styles.info}>
                    <Pressable
                      onPress={() => router.push(`/book/${item.book.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`查看《${item.book.title}》详情`}
                    >
                      <Text variant="titleSmall" style={styles.bookTitle} numberOfLines={2}>
                        {item.book.title}
                      </Text>
                      <Text variant="bodySmall" style={styles.authors} numberOfLines={1}>
                        {item.book.authors.join(' · ') || '未知作者'}
                      </Text>
                    </Pressable>
                    <View style={styles.metaRow}>
                      <Chip
                        compact
                        style={styles.statusChip}
                        onPress={() => setStatusTarget(item)}
                        accessibilityLabel={`修改《${item.book.title}》的阅读状态，当前为${SHELF_STATUS_LABELS[item.status]}`}
                        accessibilityHint="打开阅读状态选择"
                      >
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
                        accessibilityLabel={`继续阅读《${item.book.title}》`}
                      >
                        继续阅读
                      </Button>
                      <Button
                        compact
                        mode="text"
                        onPress={() => handleRemove(item)}
                        disabled={removingId != null}
                        loading={removingId === item.book.id}
                        accessibilityLabel={`将《${item.book.title}》移出书架`}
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
      {statusTarget === null ? <PostFab /> : null}
      <Modal
        transparent
        animationType="fade"
        visible={statusTarget !== null}
        onRequestClose={closeStatusModal}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeStatusModal}
            accessibilityRole="button"
            accessibilityLabel="关闭阅读状态选择"
          />
          <View style={styles.modalCard}>
            <Text variant="titleMedium" style={styles.modalTitle}>
              修改阅读状态
            </Text>
            <Text variant="bodySmall" style={styles.modalSubtitle} numberOfLines={2}>
              {statusTarget ? `《${statusTarget.book.title}》` : ''}
            </Text>
            {(['WANT_TO_READ', 'READING', 'FINISHED'] as ShelfStatus[]).map((status) => {
              const active = statusTarget?.status === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => {
                    void handleStatusSelect(status);
                  }}
                  disabled={statusSaving}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: statusSaving }}
                  accessibilityLabel={`设为${SHELF_STATUS_LABELS[status]}`}
                  style={({ pressed }) => [
                    styles.statusOption,
                    active && styles.statusOptionActive,
                    pressed && styles.statusOptionPressed,
                  ]}
                >
                  <Text style={[styles.statusOptionLabel, active && styles.statusOptionLabelActive]}>
                    {SHELF_STATUS_LABELS[status]}
                  </Text>
                  {active ? <Text style={styles.statusOptionCheck}>✓</Text> : null}
                </Pressable>
              );
            })}
            <Button
              mode="text"
              onPress={closeStatusModal}
              disabled={statusSaving}
              style={styles.modalCancel}
            >
              取消
            </Button>
          </View>
        </View>
      </Modal>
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
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  statusOptionActive: {
    backgroundColor: '#dbeafe',
    borderColor: COLORS.primary,
  },
  statusOptionPressed: {
    opacity: 0.85,
  },
  statusOptionLabel: {
    color: COLORS.text,
    fontSize: 14,
  },
  statusOptionLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  statusOptionCheck: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  modalTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  modalSubtitle: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  modalCancel: {
    marginTop: 10,
  },
});
