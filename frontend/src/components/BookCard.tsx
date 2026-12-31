import React, { memo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { BookCover } from '@/components/BookCover';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { Book } from '@/types/book';
import { translateBookTag } from '@/utils/bookTags';

interface BookCardProps {
  book: Book;
  onPress: (book: Book) => void;
}

export function coverHeightFor(book: Book): number {
  return 180 + (Math.abs(book.id) % 3) * 14;
}

export const BookCard = memo(function BookCard({ book, onPress }: BookCardProps) {
  const styles = useThemedStyles(baseStyles);
  const isChinese = book.language?.toLowerCase().startsWith('zh') ?? false;
  const primaryTag = translateBookTag(book.tags[0] ?? '') ?? '公版书';
  const tagLabel = isChinese
    ? `中文 · ${primaryTag}`
    : primaryTag;
  return (
    <Pressable
      onPress={() => onPress(book)}
      accessibilityRole="button"
      accessibilityLabel={`查看《${book.title}》`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <BookCover book={book} height={coverHeightFor(book)} radius={12} />
      <Text variant="titleSmall" style={styles.title} numberOfLines={2}>
        {book.title}
      </Text>
      <Text variant="bodySmall" style={styles.author} numberOfLines={1}>
        {book.authors.join(' · ') || '未知作者'}
      </Text>
      <View style={styles.metaRow}>
        <Text variant="labelSmall" style={styles.tag} numberOfLines={1}>
          {tagLabel}
        </Text>
        <Text variant="labelSmall" style={styles.meta}>
          {book.chapterCount} 章
        </Text>
      </View>
    </Pressable>
  );
});

const baseStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 8,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      web: {
        boxShadow: '0 1px 2px rgba(43, 29, 22, 0.03), 0 10px 26px rgba(43, 29, 22, 0.05)',
      },
      default: {
        shadowColor: '#2b1d16',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      },
    }),
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
  title: {
    marginTop: 10,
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  tag: {
    flex: 1,
    color: COLORS.primary,
  },
  meta: {
    color: COLORS.textMuted,
  },
});
