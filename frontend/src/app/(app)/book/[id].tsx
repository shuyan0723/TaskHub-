import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Chip, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { booksApi } from '@/api/books';
import { BookCover } from '@/components/BookCover';
import { COLORS } from '@/theme';
import type { Book } from '@/types/book';
import { getErrorMessage } from '@/utils/error';

export default function BookDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bookId = Number(params.id);

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!Number.isInteger(bookId) || bookId <= 0) {
      setError('无效的书籍 ID');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setBook(await booksApi.getById(bookId));
    } catch (err) {
      setError(getErrorMessage(err, '加载书籍详情失败'));
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '书籍详情',
          headerStyle: { backgroundColor: COLORS.primary },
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

          {book.tags.length > 0 ? (
            <View style={styles.tags}>
              {book.tags.slice(0, 8).map((tag) => (
                <Chip key={tag} compact style={styles.tagChip}>
                  {tag}
                </Chip>
              ))}
            </View>
          ) : null}

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                简介
              </Text>
              <Text variant="bodyMedium" style={styles.description}>
                {book.description || '这本书暂时没有简介。'}
              </Text>
            </Card.Content>
          </Card>

          <Card style={styles.card} mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                开始阅读
              </Text>
              <Text variant="bodySmall" style={styles.hint}>
                阅读时自动累计金币。当前从第一章开始阅读，阅读进度将在后续阶段保存。
              </Text>
              <Button
                mode="contained"
                icon="book-open-page-variant-outline"
                onPress={() => router.push(`/reader/${book.id}`)}
                style={styles.readButton}
              >
                开始阅读
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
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
  tagChip: {
    backgroundColor: '#eef2ff',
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
  hint: {
    color: COLORS.textMuted,
    lineHeight: 21,
  },
  readButton: {
    marginTop: 16,
  },
});
