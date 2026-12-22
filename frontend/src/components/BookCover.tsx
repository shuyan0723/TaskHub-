import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Text } from 'react-native-paper';

import { resolveAssetUrl } from '@/api/http';
import type { Book } from '@/types/book';

const COVER_PALETTES = [
  ['#dbeafe', '#2563eb'],
  ['#dcfce7', '#059669'],
  ['#fef3c7', '#d97706'],
  ['#ffe4e6', '#e11d48'],
  ['#ede9fe', '#7c3aed'],
  ['#cffafe', '#0891b2'],
] as const;

interface BookCoverProps {
  book: Pick<Book, 'id' | 'title' | 'authors' | 'coverUrl'>;
  height: number;
  radius?: number;
  width?: number;
  compact?: boolean;
}

export function BookCover({ book, height, radius = 18, width, compact = false }: BookCoverProps) {
  const coverUrl = resolveAssetUrl(book.coverUrl);
  const [background, accent] = COVER_PALETTES[Math.abs(book.id) % COVER_PALETTES.length];
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setCoverFailed(false);
  }, [coverUrl]);

  const showCoverImage = Boolean(coverUrl) && !coverFailed;

  return (
    <View style={[styles.cover, { height, width, borderRadius: radius, backgroundColor: background }]}>
      {showCoverImage ? (
        <>
          <Image
            source={{ uri: coverUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            blurRadius={18}
            transition={200}
          />
          <View style={styles.coverShade} />
          <Image
            source={{ uri: coverUrl }}
            style={[styles.coverImage, compact && styles.coverImageCompact]}
            contentFit="contain"
            transition={200}
            onError={() => setCoverFailed(true)}
          />
        </>
      ) : (
        <>
          <View style={[styles.bubbleLarge, { backgroundColor: accent }]} />
          <View style={[styles.bubbleSmall, { backgroundColor: accent }]} />
          <Text
            variant={compact ? 'labelLarge' : 'titleMedium'}
            style={styles.coverTitle}
            numberOfLines={compact ? 3 : 4}
          >
            {book.title}
          </Text>
          {compact ? null : (
            <Text variant="labelSmall" style={styles.coverAuthor} numberOfLines={1}>
              {book.authors[0] ?? '公版书'}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
    padding: 14,
    justifyContent: 'flex-end',
  },
  bubbleLarge: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    right: -58,
    top: -40,
    opacity: 0.18,
  },
  bubbleSmall: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    left: -24,
    bottom: -20,
    opacity: 0.14,
  },
  coverShade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.26)',
  },
  coverImage: {
    position: 'absolute',
    top: 8,
    right: 8,
    bottom: 8,
    left: 8,
    borderRadius: 8,
  },
  coverImageCompact: {
    top: 5,
    right: 5,
    bottom: 5,
    left: 5,
    borderRadius: 6,
  },
  coverTitle: {
    color: '#0f172a',
    fontWeight: '700',
    paddingRight: 20,
  },
  coverAuthor: {
    marginTop: 8,
    color: '#334155',
  },
});
