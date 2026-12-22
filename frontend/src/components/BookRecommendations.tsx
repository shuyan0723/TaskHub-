import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';

import { BookCover } from '@/components/BookCover';
import { useRecommendations } from '@/hooks/useRecommendations';
import { COLORS } from '@/theme';
import type { RecommendationItem } from '@/types/recommendation';

export function BookRecommendations() {
  const router = useRouter();
  const { items, page, hasMore, loading, error, refresh, nextBatch } = useRecommendations();
  const canShuffle = hasMore || page > 0;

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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}
      >
        {items.map((item) => (
          <RecommendationCard key={item.book.id} item={item} onPress={() => router.push(`/book/${item.book.id}`)} />
        ))}
      </ScrollView>
    </View>
  );
}

function RecommendationCard({ item, onPress }: { item: RecommendationItem; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`查看推荐书籍《${item.book.title}》`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <BookCover book={item.book} width={124} height={166} radius={12} compact />
      <Text variant="titleSmall" style={styles.bookTitle} numberOfLines={2}>
        {item.book.title}
      </Text>
      <Text variant="bodySmall" style={styles.author} numberOfLines={1}>
        {item.book.authors.join(' · ') || '未知作者'}
      </Text>
      <View style={styles.reasonPill}>
        <Text variant="labelSmall" style={styles.reasonText} numberOfLines={1}>
          {item.reason}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 18,
    paddingTop: 4,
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
  cards: {
    gap: 10,
    paddingBottom: 4,
  },
  card: {
    width: 134,
    padding: 5,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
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
    lineHeight: 19,
  },
  author: {
    marginTop: 3,
    color: COLORS.textMuted,
  },
  reasonPill: {
    marginTop: 7,
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#fef3c7',
  },
  reasonText: {
    color: '#b45309',
    maxWidth: 116,
  },
});
