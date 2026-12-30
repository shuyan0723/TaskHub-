import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { BookCard, coverHeightFor } from '@/components/BookCard';
import { useResponsive } from '@/responsive';
import type { Book } from '@/types/book';

interface BookMasonryProps {
  books: Book[];
  onPress: (book: Book) => void;
}

/**
 * Responsive masonry. Mobile keeps two columns; tablets grow to three and
 * desktop / wide screens use four or five columns with balanced heights.
 */
export function BookMasonry({ books, onPress }: BookMasonryProps) {
  const { bookColumns, isMobile } = useResponsive();
  const columns = useMemo(() => {
    const buckets: Book[][] = Array.from({ length: bookColumns }, () => []);
    const heights = Array.from({ length: bookColumns }, () => 0);
    for (const book of books) {
      let target = 0;
      for (let index = 1; index < buckets.length; index += 1) {
        if (heights[index] < heights[target]) {
          target = index;
        }
      }
      buckets[target].push(book);
      heights[target] += coverHeightFor(book) + 128;
    }
    return buckets;
  }, [bookColumns, books]);

  return (
    <View style={[styles.columns, { gap: isMobile ? 6 : 10 }]}>
      {columns.map((column, index) => (
        <View key={`book-column-${index}`} style={[styles.column, { gap: isMobile ? 3 : 4 }]}>
          {column.map((book) => (
            <BookCard key={book.id} book={book} onPress={onPress} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
});
