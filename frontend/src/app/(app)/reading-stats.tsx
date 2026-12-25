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

import { readingStatsApi } from '@/api/readingStats';
import { BookCover } from '@/components/BookCover';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { ReadingStatsSummary } from '@/types/readingStats';
import { getErrorMessage } from '@/utils/error';

function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) {
    return '0 分钟';
  }
  if (totalSeconds < 60) {
    return `${totalSeconds} 秒`;
  }
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return minutes > 0 ? `${hours} 小时 ${minutes} 分` : `${hours} 小时`;
  }
  return `${minutes} 分钟`;
}

function formatLastRead(value: string | null): string {
  if (!value) {
    return '暂无阅读记录';
  }
  const date = dayjs(value);
  if (!date.isValid()) {
    return '暂无阅读记录';
  }
  return date.format('MM-DD HH:mm');
}

export default function ReadingStatsScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [summary, setSummary] = useState<ReadingStatsSummary | null>(null);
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
      const data = await readingStatsApi.summary();
      setSummary(data);
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载阅读明细失败'));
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

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '阅读明细',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        {loading && !summary ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : error && !summary ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">阅读明细加载失败</Text>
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
              <Card.Content>
                <View style={styles.summaryHeader}>
                  <View>
                    <Text variant="titleMedium" style={styles.summaryTitle}>
                      我的阅读
                    </Text>
                    <Text style={styles.summaryHint}>每一本书读了多少、赚了多少金币</Text>
                  </View>
                  <View style={styles.summaryIcon}>
                    <MaterialCommunityIcons
                      name="book-open-page-variant-outline"
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>
                </View>
                <View style={styles.summaryGrid}>
                  <View style={styles.summaryCell}>
                    <Text style={styles.summaryValue}>
                      {formatDuration(summary?.todayReadingSeconds ?? 0)}
                    </Text>
                    <Text style={styles.summaryLabel}>今日阅读</Text>
                  </View>
                  <View style={styles.summaryCell}>
                    <Text style={styles.summaryValue}>
                      {formatDuration(summary?.totalReadingSeconds ?? 0)}
                    </Text>
                    <Text style={styles.summaryLabel}>累计阅读</Text>
                  </View>
                  <View style={styles.summaryCell}>
                    <Text style={styles.summaryValue}>
                      {(summary?.totalCoinsEarned ?? 0).toLocaleString()}
                    </Text>
                    <Text style={styles.summaryLabel}>阅读金币</Text>
                  </View>
                  <View style={styles.summaryCell}>
                    <Text style={styles.summaryValue}>{summary?.bookCount ?? 0}</Text>
                    <Text style={styles.summaryLabel}>读过的书</Text>
                  </View>
                </View>
              </Card.Content>
            </Card>

            <View style={styles.noteRow}>
              <MaterialCommunityIcons
                name="information-outline"
                size={16}
                color={COLORS.textMuted}
              />
              <Text style={styles.noteText}>
                按书统计从本次更新后开始累计，之前读过的书会显示 0 分钟；之后每次阅读会自动记录时长和金币。
              </Text>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                读过的书 · {summary?.bookCount ?? 0}
              </Text>
            </View>

            {!summary || summary.books.length === 0 ? (
              <Card style={styles.emptyCard} mode="outlined">
                <Card.Content style={styles.emptyContent}>
                  <MaterialCommunityIcons
                    name="bookshelf"
                    size={38}
                    color={COLORS.textMuted}
                  />
                  <Text variant="titleSmall" style={styles.emptyTitle}>
                    还没有阅读记录
                  </Text>
                  <Text style={styles.emptyText}>
                    去书库挑一本喜欢的书开始阅读吧，读过的书会出现在这里。
                  </Text>
                  <Button
                    mode="contained"
                    onPress={() => router.push('/')}
                    style={styles.emptyButton}
                  >
                    去发现好书
                  </Button>
                </Card.Content>
              </Card>
            ) : (
              summary.books.map((item) => (
                <Pressable
                  key={item.book.id}
                  onPress={() => router.push(`/book/${item.book.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.book.title}，阅读${formatDuration(item.readingSeconds)}，获得${item.coinsEarned}金币`}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <Card style={styles.bookCard} mode="outlined">
                    <Card.Content style={styles.bookRow}>
                      <BookCover
                        book={item.book}
                        width={64}
                        height={88}
                        radius={8}
                        compact
                      />
                      <View style={styles.bookInfo}>
                        <Text
                          variant="titleSmall"
                          style={styles.bookTitle}
                          numberOfLines={1}
                        >
                          {item.book.title}
                        </Text>
                        <Text style={styles.bookAuthors} numberOfLines={1}>
                          {item.book.authors.length > 0
                            ? item.book.authors.join(' / ')
                            : '未知作者'}
                        </Text>
                        <View style={styles.bookStatsRow}>
                          <View style={styles.bookStat}>
                            <MaterialCommunityIcons
                              name="clock-outline"
                              size={14}
                              color={COLORS.primary}
                            />
                            <Text style={styles.bookStatText}>
                              阅读 {formatDuration(item.readingSeconds)}
                            </Text>
                          </View>
                          <View style={styles.bookStat}>
                            <MaterialCommunityIcons
                              name="cash-multiple"
                              size={14}
                              color="#b45309"
                            />
                            <Text style={styles.bookStatText}>
                              {item.coinsEarned.toLocaleString()} 金币
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.bookLastRead}>
                          最近阅读：{formatLastRead(item.lastReadAt)}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={20}
                        color={COLORS.textMuted}
                      />
                    </Card.Content>
                  </Card>
                </Pressable>
              ))
            )}

            {summary && summary.books.length > 0 ? (
              <Text style={styles.footerHint}>
                点击书籍可查看详情，继续阅读会继续累计时长和金币
              </Text>
            ) : null}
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
  },
  pressed: {
    opacity: 0.85,
  },
  summaryCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 18,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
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
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
  },
  summaryCell: {
    width: '50%',
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  summaryLabel: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  noteText: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  sectionHeader: {
    marginBottom: 8,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  bookCard: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 6,
  },
  bookTitle: {
    color: COLORS.text,
    fontWeight: '700',
  },
  bookAuthors: {
    marginTop: 3,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  bookStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 7,
  },
  bookStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bookStatText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  bookLastRead: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  emptyCard: {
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
  emptyButton: {
    marginTop: 16,
  },
  footerHint: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
});
