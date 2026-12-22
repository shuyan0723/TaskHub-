import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { BookCard, coverHeightFor } from '@/components/BookCard';
import type { Book } from '@/types/book';

interface BookMasonryProps {
  books: Book[];
  onPress: (book: Book) => void;
}

export function BookMasonry({ books, onPress }: BookMasonryProps) {
  const { left, right } = useMemo(() => {
    const leftColumn: Book[] = [];
    const rightColumn: Book[] = [];
    let leftHeight = 0;
    let rightHeight = 0;
    for (const book of books) {
      const estimatedHeight = coverHeightFor(book) + 104;
      if (leftHeight <= rightHeight) {
        leftColumn.push(book);
        leftHeight += estimatedHeight;
      } else {
        rightColumn.push(book);
        rightHeight += estimatedHeight;
      }
    }
    return { left: leftColumn, right: rightColumn };
  }, [books]);

  return (
    <View style={styles.columns}>
      <View style={styles.column}>
        {left.map((book) => (
          <BookCard key={book.id} book={book} onPress={onPress} />
        ))}
      </View>
      <View style={styles.column}>
        {right.map((book) => (
          <BookCard key={book.id} book={book} onPress={onPress} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
  },
});
