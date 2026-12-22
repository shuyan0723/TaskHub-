import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';

import { BookCover } from '@/components/BookCover';
import { coverHeightFor } from '@/components/BookCard';
import { useRecommendations } from '@/hooks/useRecommendations';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { RecommendationItem } from '@/types/recommendation';
import { translateBookTag, translateRecommendationReason } from '@/utils/bookTags';

export function BookRecommendations() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { items, page, hasMore, loading, error, refresh, nextBatch } = useRecommendations();
  const canShuffle = hasMore || page > 0;

  const columns = useMemo(() => {
    const left: RecommendationItem[] = [];
    const right: RecommendationItem[] = [];
    let leftHeight = 0;
    let rightHeight = 0;
    for (const item of items) {
      const estimatedHeight = coverHeightFor(item.book) + 128;
      if (leftHeight <= rightHeight) {
        left.push(item);
        leftHeight += estimatedHeight;
      } else {
        right.push(item);
        rightHeight += estimatedHeight;
      }
    }
    return { left, right };
  }, [items]);

  if (loading && items.length === 0) {
    return (
      <View style={styles.section}>
        <Text variant="titleMedium" style={styles.title}>
          为你推荐
        </Text>
        <ActivityIndicator style={styles.loader} color={COLORS.primary} />
      </View>
    );
  }

  if (error && items.length === 0) {
    return (
      <View style={styles.section}>
        <Text variant="titleMedium" style={styles.title}>
          为你推荐
        </Text>
        <Text variant="bodySmall" style={styles.errorText}>
          {error}
        </Text>
        <Button
          mode="outlined"
          compact
          onPress={() => {
            void refresh();
          }}
        >
          重新加载
        </Button>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={styles.section}>
        <Text variant="titleMedium" style={styles.title}>
          为你推荐
        </Text>
        <Text variant="bodySmall" style={styles.emptyText}>
          暂时没有更多推荐，去首页继续找书吧。
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text variant="titleMedium" style={styles.title}>
            为你推荐
          </Text>
          <Text variant="bodySmall" style={styles.subtitle}>
            根据你的书架挑选
          </Text>
        </View>
        <Button
          compact
          mode="text"
          icon="refresh"
          loading={loading}
          disabled={loading || !canShuffle}
          onPress={() => {
            void nextBatch();
          }}
        >
          换一批
        </Button>
      </View>

      {error ? (
        <Text variant="bodySmall" style={styles.errorText}>
          {error}
        </Text>
      ) : null}

      <View style={styles.columns}>
        <View style={styles.column}>
          {columns.left.map((item) => (
            <RecommendationCard
              key={item.book.id}
              item={item}
              onPress={() => router.push(`/book/${item.book.id}`)}
            />
          ))}
        </View>
        <View style={styles.column}>
          {columns.right.map((item) => (
            <RecommendationCard
              key={item.book.id}
              item={item}
              onPress={() => router.push(`/book/${item.book.id}`)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function RecommendationCard({
  item,
  onPress,
}: {
  item: RecommendationItem;
  onPress: () => void;
}) {
  const styles = useThemedStyles(baseStyles);
  const isChinese = item.book.language?.toLowerCase().startsWith('zh') ?? false;
  const primaryTag = translateBookTag(item.book.tags[0] ?? '') ?? '公版书';
  const tagLabel = isChinese
    ? `中文 · ${primaryTag}`
    : primaryTag;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`查看推荐书籍《${item.book.title}》`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <BookCover book={item.book} height={coverHeightFor(item.book)} radius={12} />
      <Text variant="titleSmall" style={styles.bookTitle} numberOfLines={2}>
        {item.book.title}
      </Text>
      <Text variant="bodySmall" style={styles.author} numberOfLines={1}>
        {item.book.authors.join(' · ') || '未知作者'}
      </Text>
      <View style={styles.metaRow}>
        <Text variant="labelSmall" style={styles.tag} numberOfLines={1}>
          {tagLabel}
        </Text>
        <Text variant="labelSmall" style={styles.meta}>
          {item.book.chapterCount} 章
        </Text>
      </View>
      <View style={styles.reasonPill}>
        <Text variant="labelSmall" style={styles.reasonText} numberOfLines={1}>
          {translateRecommendationReason(item.reason)}
        </Text>
      </View>
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  section: {
    marginTop: 18,
    paddingTop: 4,
    paddingBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 2,
    color: COLORS.textMuted,
  },
  loader: {
    marginTop: 26,
  },
  errorText: {
    color: COLORS.danger,
    marginBottom: 10,
  },
  emptyText: {
    marginTop: 8,
    color: COLORS.textMuted,
  },
  columns: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pressed: {
    opacity: 0.82,
  },
  bookTitle: {
    marginTop: 8,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 20,
  },
  author: {
    marginTop: 3,
    color: COLORS.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 6,
  },
  tag: {
    flex: 1,
    color: COLORS.primary,
  },
  meta: {
    color: COLORS.textMuted,
  },
  reasonPill: {
    marginTop: 7,
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#fef3c7',
    maxWidth: '100%',
  },
  reasonText: {
    color: '#b45309',
  },
});
