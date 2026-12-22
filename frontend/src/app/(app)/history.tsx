import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { shelfApi } from '@/api/shelf';
import { BookCover } from '@/components/BookCover';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { ReadingHistoryItem } from '@/types/shelf';
import { getErrorMessage } from '@/utils/error';

function formatHistoryTime(value: string): string {
  const date = dayjs(value);
  const now = dayjs();
  if (date.isSame(now, 'day')) {
    return `今天 ${date.format('HH:mm')}`;
  }
  if (date.isSame(now.subtract(1, 'day'), 'day')) {
    return `昨天 ${date.format('HH:mm')}`;
  }
  return date.format('YYYY-MM-DD HH:mm');
}

export default function HistoryScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ReadingHistoryItem[]>([]);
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
      const data = await shelfApi.history();
      setItems(data);
      loadedOnce.current = true;
    } catch (err) {
      setError(getErrorMessage(err, '加载历史记录失败'));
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
          title: '历史记录',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : error && items.length === 0 ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">历史记录加载失败</Text>
            <Text variant="bodySmall" style={styles.stateText}>
              {error}
            </Text>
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
          <FlatList
            data={items}
            keyExtractor={(item) => `${item.book.id}-${item.chapterId}`}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 32 },
              items.length === 0 && styles.emptyContent,
            ]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void load('refresh');
                }}
                tintColor={COLORS.primary}
              />
            }
            ListHeaderComponent={
              items.length > 0 ? (
                <Text variant="bodySmall" style={styles.subtitle}>
                  共 {items.length} 本最近阅读
                </Text>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.stateBox}>
                <MaterialCommunityIcons name="history" size={46} color={COLORS.textMuted} />
                <Text variant="titleMedium" style={styles.emptyTitle}>
                  还没有阅读记录
                </Text>
                <Text variant="bodySmall" style={styles.stateText}>
                  去首页找一本书开始阅读吧。
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`继续阅读《${item.book.title}》`}
                onPress={() => router.push(`/reader/${item.book.id}`)}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <Card style={styles.card} mode="outlined">
                  <Card.Content style={styles.row}>
                    <BookCover
                      book={item.book}
                      width={64}
                      height={92}
                      radius={10}
                      compact
                    />
                    <View style={styles.info}>
                      <Text variant="titleMedium" style={styles.title} numberOfLines={2}>
                        {item.book.title}
                      </Text>
                      <Text variant="bodySmall" style={styles.author} numberOfLines={1}>
                        {item.book.authors.join(' · ') || '未知作者'}
                      </Text>
                      <Text variant="labelSmall" style={styles.progress} numberOfLines={1}>
                        第 {item.chapterIndex + 1} 章 · 第 {item.pageIndex + 1} 页
                      </Text>
                      <Text variant="labelSmall" style={styles.time} numberOfLines={1}>
                        {formatHistoryTime(item.updatedAt)}
                      </Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
                  </Card.Content>
                </Card>
              </Pressable>
            )}
          />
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
  loader: {
    marginTop: 80,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  emptyContent: {
    flexGrow: 1,
  },
  subtitle: {
    marginBottom: 12,
    color: COLORS.textMuted,
  },
  card: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  info: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 22,
  },
  author: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  progress: {
    marginTop: 8,
    color: COLORS.primary,
  },
  time: {
    marginTop: 3,
    color: COLORS.textMuted,
  },
  pressed: {
    opacity: 0.82,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    paddingTop: 90,
  },
  emptyTitle: {
    marginTop: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  stateText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
