import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { novelsApi } from '@/api/novels';
import { NovelCover } from '@/components/NovelCover';
import { NovelFormModal } from '@/components/NovelFormModal';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import {
  formatNovelNumber,
  NOVEL_STATUS_LABELS,
  type NovelSummary,
} from '@/types/novel';
import { getErrorMessage } from '@/utils/error';

type TabKey = 'mine' | 'square';

function formatUpdated(value: string): string {
  const date = dayjs(value);
  if (!date.isValid()) {
    return '';
  }
  return date.format('MM-DD HH:mm');
}

export default function MyNovelsScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('mine');
  const [mine, setMine] = useState<NovelSummary[]>([]);
  const [square, setSquare] = useState<NovelSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    setError(null);
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    try {
      const [myNovels, squareNovels] = await Promise.all([
        novelsApi.mine(),
        novelsApi.square(),
      ]);
      setMine(myNovels);
      setSquare(squareNovels);
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载小说失败'));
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

  const totalWords = mine.reduce((sum, item) => sum + item.wordCount, 0);
  const totalHeat = mine.reduce((sum, item) => sum + item.heat, 0);

  function renderNovelCard(item: NovelSummary, showAuthor: boolean) {
    return (
      <Pressable
        key={item.id}
        onPress={() => router.push(`/novel/${item.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}，${NOVEL_STATUS_LABELS[item.status]}`}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <Card style={styles.novelCard} mode="outlined">
          <Card.Content style={styles.novelRow}>
            <NovelCover
              title={item.title}
              coverColor={item.coverColor}
              width={72}
              height={96}
              borderRadius={10}
              fontSize={24}
            />
            <View style={styles.novelInfo}>
              <View style={styles.novelTitleRow}>
                <Text variant="titleMedium" style={styles.novelTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.statusLabel}>{NOVEL_STATUS_LABELS[item.status]}</Text>
              </View>
              <Text style={styles.novelMeta} numberOfLines={1}>
                {showAuthor ? `${item.authorName} · ` : ''}
                {item.genre} · {item.chapterCount} 章 · {formatNovelNumber(item.wordCount)} 字
              </Text>
              <Text style={styles.novelSynopsis} numberOfLines={2}>
                {item.synopsis || '还没有作品简介'}
              </Text>
              <View style={styles.novelStatsRow}>
                <View style={styles.novelStat}>
                  <MaterialCommunityIcons name="fire" size={14} color="#f97316" />
                  <Text style={styles.novelStatText}>热度 {formatNovelNumber(item.heat)}</Text>
                </View>
                <View style={styles.novelStat}>
                  <MaterialCommunityIcons
                    name="eye-outline"
                    size={14}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.novelStatText}>{formatNovelNumber(item.viewCount)}</Text>
                </View>
                <View style={styles.novelStat}>
                  <MaterialCommunityIcons
                    name="heart-outline"
                    size={14}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.novelStatText}>{formatNovelNumber(item.likeCount)}</Text>
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>
      </Pressable>
    );
  }

  const items = tab === 'mine' ? mine : square;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '我的小说',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : error && mine.length === 0 && square.length === 0 ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">小说加载失败</Text>
            <Text style={styles.stateText}>{error}</Text>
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
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 32 },
            ]}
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
            <Card style={styles.summaryCard} mode="outlined">
              <Card.Content style={styles.summaryContent}>
                <View style={styles.summaryHeader}>
                  <View>
                    <Text variant="titleMedium" style={styles.summaryTitle}>
                      创作中心
                    </Text>
                    <Text style={styles.summaryHint}>
                      写下你的故事，让热度慢慢长起来
                    </Text>
                  </View>
                  <View style={styles.summaryIcon}>
                    <MaterialCommunityIcons
                      name="notebook-edit-outline"
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>
                </View>
                <View style={styles.summaryStats}>
                  <View style={styles.summaryStat}>
                    <Text style={styles.summaryValue}>{mine.length}</Text>
                    <Text style={styles.summaryLabel}>作品</Text>
                  </View>
                  <View style={styles.summaryStat}>
                    <Text style={styles.summaryValue}>{formatNovelNumber(totalWords)}</Text>
                    <Text style={styles.summaryLabel}>累计字数</Text>
                  </View>
                  <View style={styles.summaryStat}>
                    <Text style={styles.summaryValue}>{formatNovelNumber(totalHeat)}</Text>
                    <Text style={styles.summaryLabel}>累计热度</Text>
                  </View>
                </View>
              </Card.Content>
            </Card>

            <View style={styles.tabRow}>
              <Pressable
                onPress={() => setTab('mine')}
                accessibilityRole="button"
                accessibilityState={{ selected: tab === 'mine' }}
                style={[styles.tab, tab === 'mine' && styles.tabActive]}
              >
                <Text style={[styles.tabText, tab === 'mine' && styles.tabTextActive]}>
                  我的作品
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab('square')}
                accessibilityRole="button"
                accessibilityState={{ selected: tab === 'square' }}
                style={[styles.tab, tab === 'square' && styles.tabActive]}
              >
                <Text style={[styles.tabText, tab === 'square' && styles.tabTextActive]}>
                  小说广场
                </Text>
              </Pressable>
            </View>

            {error ? <Text style={styles.inlineError}>{error}</Text> : null}

            {tab === 'mine' ? (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>我的作品 · {mine.length}</Text>
                  <Button
                    mode="contained"
                    compact
                    icon="plus"
                    onPress={() => setCreateVisible(true)}
                  >
                    新建小说
                  </Button>
                </View>
                {mine.length === 0 ? (
                  <Card style={styles.emptyCard} mode="outlined">
                    <Card.Content style={styles.emptyContent}>
                      <MaterialCommunityIcons
                        name="book-edit-outline"
                        size={36}
                        color={COLORS.primary}
                      />
                      <Text variant="titleSmall" style={styles.emptyTitle}>
                        还没有作品
                      </Text>
                      <Text style={styles.emptyText}>
                        点击右上角「新建小说」，开始写下你的第一个故事。
                      </Text>
                    </Card.Content>
                  </Card>
                ) : (
                  mine.map((item) => renderNovelCard(item, false))
                )}
              </>
            ) : (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>小说广场 · {square.length}</Text>
                  <Text style={styles.squareHint}>按热度排序</Text>
                </View>
                {square.length === 0 ? (
                  <Card style={styles.emptyCard} mode="outlined">
                    <Card.Content style={styles.emptyContent}>
                      <MaterialCommunityIcons
                        name="book-search-outline"
                        size={36}
                        color={COLORS.textMuted}
                      />
                      <Text variant="titleSmall" style={styles.emptyTitle}>
                        广场还没有公开的小说
                      </Text>
                      <Text style={styles.emptyText}>
                        发布你的作品后，它就会出现在小说广场里。
                      </Text>
                    </Card.Content>
                  </Card>
                ) : (
                  square.map((item) => renderNovelCard(item, true))
                )}
              </>
            )}

            {items.length > 0 ? (
              <Text style={styles.footerHint}>
                最近更新：{formatUpdated(items[0].updatedAt)}
              </Text>
            ) : null}
          </ScrollView>
        )}
      </View>

      <NovelFormModal
        visible={createVisible}
        mode="create"
        onClose={() => setCreateVisible(false)}
        onSaved={(novel) => {
          setCreateVisible(false);
          router.push(`/novel/${novel.id}`);
        }}
      />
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
  },
  pressed: {
    opacity: 0.85,
  },
  summaryCard: {
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 18,
  },
  summaryContent: {
    paddingVertical: 16,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  summaryTitle: {
    color: COLORS.text,
    fontWeight: '700',
  },
  summaryHint: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
  },
  summaryStats: {
    flexDirection: 'row',
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLabel: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#eff6ff',
  },
  tabText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  inlineError: {
    marginBottom: 10,
    color: COLORS.danger,
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  squareHint: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  novelCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  novelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  novelInfo: {
    flex: 1,
    marginLeft: 14,
  },
  novelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  novelTitle: {
    flex: 1,
    color: COLORS.text,
    fontWeight: '700',
  },
  statusLabel: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  novelMeta: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  novelSynopsis: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  novelStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  novelStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  novelStatText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  emptyCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyTitle: {
    marginTop: 10,
    color: COLORS.text,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  footerHint: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
});
