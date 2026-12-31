import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Text } from 'react-native-paper';

import { resolveAssetUrl } from '@/api/http';
import type { Book } from '@/types/book';
import { getCoverTheme, type CoverTheme } from '@/utils/coverTheme';

const COVER_SERIF = Platform.select({
  ios: 'Songti SC',
  android: 'serif',
  web: 'Georgia, "Noto Serif SC", "Songti SC", serif',
  default: 'serif',
});

const STAR_POINTS = [
  [24, 30],
  [122, 20],
  [88, 58],
  [142, 64],
  [35, 86],
  [105, 104],
  [58, 132],
] as const;

const COVER_ICONS: Record<string, string> = {
  knowledge: 'head-lightbulb-outline',
  scifi: 'orbit',
  mystery: 'fingerprint',
  poetry: 'feather',
  history: 'castle',
  children: 'star-four-points',
  romance: 'heart-outline',
  adventure: 'compass-outline',
  classic: 'book-open-page-variant-outline',
};

interface BookCoverProps {
  book: Pick<Book, 'id' | 'title' | 'authors' | 'coverUrl' | 'tags' | 'language' | 'source'>;
  height: number;
  radius?: number;
  width?: number;
  compact?: boolean;
}

interface CoverArtworkProps {
  theme: CoverTheme;
  height: number;
  compact: boolean;
}

function coverMonogram(title: string, compact: boolean): string {
  const normalized = title.trim();
  if (!normalized) {
    return '书';
  }
  const chinese = normalized.replace(/[^\u4e00-\u9fff]/g, '');
  if (/^[\s"'《【(]*[\u4e00-\u9fff]/.test(normalized)) {
    return Array.from(chinese).slice(0, compact ? 1 : 2).join('') || '书';
  }
  const stopWords = new Set(['the', 'a', 'an', 'of', 'and', 'to', 'in', 'on', 'for', 'with']);
  const words = normalized
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !stopWords.has(word.toLowerCase()));
  if (words.length === 0) {
    return normalized.slice(0, 1).toUpperCase();
  }
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function CoverArtwork({ theme, height, compact }: CoverArtworkProps) {
  const s = height / 180;
  const artOpacity = compact ? 0.6 : 1;

  const stars = STAR_POINTS.map(([x, y], index) => (
    <View
      key={index}
      style={{
        position: 'absolute',
        left: x * s,
        top: y * s,
        width: Math.max(2, 3 * s),
        height: Math.max(2, 3 * s),
        borderRadius: 99,
        backgroundColor: theme.accent,
        opacity: 0.36 * artOpacity,
      }}
    />
  ));

  switch (theme.pattern) {
    case 'constellation':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 1.18,
              height: height * 1.18,
              borderRadius: height * 0.59,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.4 * artOpacity,
              right: -height * 0.44,
              top: -height * 0.25,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.63,
              height: height * 0.63,
              borderRadius: height * 0.315,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.28 * artOpacity,
              right: -height * 0.08,
              top: height * 0.02,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 1,
              height: height * 0.5,
              left: height * 0.18,
              top: height * 0.13,
              backgroundColor: theme.accent,
              opacity: 0.28 * artOpacity,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: Math.max(6, height * 0.045),
              height: Math.max(6, height * 0.045),
              borderRadius: 99,
              backgroundColor: theme.accent,
              opacity: 0.85 * artOpacity,
              right: height * 0.2,
              top: height * 0.3,
            }}
          />
          {stars}
        </View>
      );
    case 'orbits':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {[0.16, 0.36, 0.56, 0.76].map((x) => (
            <View
              key={`v-${x}`}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: height * x,
                width: 1,
                backgroundColor: theme.accent,
                opacity: 0.1 * artOpacity,
              }}
            />
          ))}
          {[0.2, 0.48, 0.76].map((y) => (
            <View
              key={`h-${y}`}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: height * y,
                height: 1,
                backgroundColor: theme.accent,
                opacity: 0.1 * artOpacity,
              }}
            />
          ))}
          <View
            style={{
              position: 'absolute',
              width: height * 1.46,
              height: height * 0.44,
              borderRadius: height * 0.22,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.45 * artOpacity,
              right: -height * 0.4,
              top: height * 0.12,
              transform: [{ rotate: '-22deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 1.08,
              height: height * 0.32,
              borderRadius: height * 0.16,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.3 * artOpacity,
              left: -height * 0.2,
              top: height * 0.46,
              transform: [{ rotate: '20deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: Math.max(7, height * 0.055),
              height: Math.max(7, height * 0.055),
              borderRadius: 99,
              backgroundColor: theme.accent,
              opacity: 0.95 * artOpacity,
              right: height * 0.24,
              top: height * 0.3,
              shadowColor: theme.accent,
              shadowOpacity: 0.9,
              shadowRadius: 12,
            }}
          />
          {stars}
        </View>
      );
    case 'blade':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 1.08,
              height: height * 1.08,
              borderRadius: height * 0.54,
              backgroundColor: theme.accent,
              opacity: 0.14 * artOpacity,
              right: -height * 0.38,
              top: -height * 0.35,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 1.55,
              height: height * 0.055,
              borderRadius: 99,
              backgroundColor: theme.accent,
              opacity: 0.35 * artOpacity,
              left: -height * 0.28,
              top: height * 0.48,
              transform: [{ rotate: '-27deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 1.25,
              height: height * 0.026,
              borderRadius: 99,
              backgroundColor: theme.accent,
              opacity: 0.22 * artOpacity,
              left: height * 0.08,
              top: height * 0.4,
              transform: [{ rotate: '-27deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.7,
              height: height * 0.7,
              borderRadius: height * 0.35,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.32 * artOpacity,
              right: -height * 0.18,
              bottom: -height * 0.22,
            }}
          />
        </View>
      );
    case 'ink':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 0.92,
              height: height * 0.92,
              borderRadius: height * 0.46,
              backgroundColor: '#334155',
              opacity: 0.08 * artOpacity,
              left: -height * 0.36,
              top: -height * 0.28,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 1,
              height: height * 0.46,
              left: height * 0.18,
              top: 0,
              backgroundColor: theme.accent,
              opacity: 0.28 * artOpacity,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 1,
              height: height * 0.32,
              left: height * 0.26,
              top: 0,
              backgroundColor: theme.accent,
              opacity: 0.17 * artOpacity,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.2,
              height: height * 0.2,
              borderRadius: height * 0.035,
              backgroundColor: theme.accent,
              opacity: 0.9 * artOpacity,
              right: height * 0.15,
              top: height * 0.14,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: '-4deg' }],
            }}
          >
            <Text
              style={{
                color: '#fff7ed',
                fontFamily: COVER_SERIF,
                fontSize: height * 0.13,
                fontWeight: '700',
                lineHeight: height * 0.17,
              }}
            >
              诗
            </Text>
          </View>
        </View>
      );
    case 'arches':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 0.82,
              height: height * 0.82,
              borderTopLeftRadius: height * 0.41,
              borderTopRightRadius: height * 0.41,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: theme.accent,
              opacity: 0.32 * artOpacity,
              right: -height * 0.12,
              bottom: -height * 0.08,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.48,
              height: height * 0.48,
              borderTopLeftRadius: height * 0.24,
              borderTopRightRadius: height * 0.24,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: theme.accent,
              opacity: 0.22 * artOpacity,
              right: -height * 0.02,
              bottom: -height * 0.08,
            }}
          />
          {[0.2, 0.8].map((x) => (
            <View
              key={x}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: height * x,
                width: 1,
                backgroundColor: theme.accent,
                opacity: 0.16 * artOpacity,
              }}
            />
          ))}
        </View>
      );
    case 'bubbles':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {[
            [0.7, 0.1, 0.42],
            [0.1, 0.35, 0.28],
            [0.76, 0.45, 0.22],
            [0.34, 0.62, 0.18],
          ].map(([x, y, size], index) => (
            <View
              key={index}
              style={{
                position: 'absolute',
                width: height * size,
                height: height * size,
                borderRadius: height * size,
                backgroundColor: index % 2 === 0 ? theme.accent : '#ffffff',
                opacity: (index % 2 === 0 ? 0.28 : 0.16) * artOpacity,
                left: height * x,
                top: height * y,
              }}
            />
          ))}
        </View>
      );
    case 'petals':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {[
            [0.62, 0.04, -28],
            [0.42, 0.2, 34],
            [0.78, 0.34, -12],
          ].map(([x, y, rotate], index) => (
            <View
              key={index}
              style={{
                position: 'absolute',
                width: height * 0.55,
                height: height * 0.22,
                borderRadius: height * 0.11,
                backgroundColor: theme.accent,
                opacity: 0.2 * artOpacity,
                left: height * x,
                top: height * y,
                transform: [{ rotate: `${rotate}deg` }],
              }}
            />
          ))}
          <View
            style={{
              position: 'absolute',
              width: height * 0.7,
              height: height * 0.7,
              borderRadius: height * 0.35,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.25 * artOpacity,
              right: -height * 0.25,
              top: -height * 0.18,
            }}
          />
        </View>
      );
    case 'compass':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 0.75,
              height: height * 0.75,
              borderRadius: height * 0.375,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.38 * artOpacity,
              right: height * 0.08,
              top: height * 0.08,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.75,
              height: 1,
              backgroundColor: theme.accent,
              opacity: 0.22 * artOpacity,
              right: height * 0.08,
              top: height * 0.455,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 1,
              height: height * 0.75,
              backgroundColor: theme.accent,
              opacity: 0.22 * artOpacity,
              right: height * 0.455,
              top: height * 0.08,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.24,
              height: height * 0.24,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.55 * artOpacity,
              right: height * 0.34,
              top: height * 0.34,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>
      );
    case 'eclipse':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 0.82,
              height: height * 0.82,
              borderRadius: height * 0.41,
              backgroundColor: theme.accent,
              opacity: 0.12 * artOpacity,
              right: -height * 0.16,
              top: -height * 0.14,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.64,
              height: height * 0.64,
              borderRadius: height * 0.32,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.32 * artOpacity,
              right: height * 0.02,
              top: -height * 0.02,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.5,
              height: height * 0.5,
              borderRadius: height * 0.25,
              backgroundColor: '#050507',
              opacity: 0.58 * artOpacity,
              right: height * 0.14,
              top: height * 0.04,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 1.2,
              height: height * 0.16,
              borderRadius: height * 0.08,
              backgroundColor: theme.accent,
              opacity: 0.12 * artOpacity,
              left: -height * 0.28,
              bottom: height * 0.12,
            }}
          />
        </View>
      );
    case 'horizon':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 1.75,
              height: height * 1.75,
              borderRadius: height * 0.875,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.32 * artOpacity,
              right: -height * 0.78,
              bottom: -height * 1.1,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 1.25,
              height: height * 1.25,
              borderRadius: height * 0.625,
              backgroundColor: theme.accent,
              opacity: 0.07 * artOpacity,
              right: -height * 0.55,
              bottom: -height * 0.85,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: Math.max(6, height * 0.055),
              height: Math.max(6, height * 0.055),
              borderRadius: 99,
              backgroundColor: theme.accent,
              opacity: 0.85 * artOpacity,
              right: height * 0.23,
              top: height * 0.2,
            }}
          />
          {stars}
        </View>
      );
    case 'grid':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {[0.14, 0.3, 0.46, 0.62, 0.78].map((x) => (
            <View
              key={`gv-${x}`}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: height * x,
                width: 1,
                backgroundColor: theme.accent,
                opacity: 0.11 * artOpacity,
              }}
            />
          ))}
          {[0.18, 0.36, 0.54, 0.72].map((y) => (
            <View
              key={`gh-${y}`}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: height * y,
                height: 1,
                backgroundColor: theme.accent,
                opacity: 0.1 * artOpacity,
              }}
            />
          ))}
          <View
            style={{
              position: 'absolute',
              width: height * 0.38,
              height: height * 0.38,
              borderRadius: height * 0.19,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.55 * artOpacity,
              right: height * 0.22,
              top: height * 0.22,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: Math.max(7, height * 0.06),
              height: Math.max(7, height * 0.06),
              borderRadius: 99,
              backgroundColor: theme.accent,
              opacity: 0.95 * artOpacity,
              right: height * 0.36,
              top: height * 0.36,
            }}
          />
        </View>
      );
    case 'prism':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {[0.72, 0.92, 1.1].map((size, index) => (
            <View
              key={`arc-${size}`}
              style={{
                position: 'absolute',
                width: height * size,
                height: height * size,
                borderRadius: height * size * 0.5,
                borderWidth: 1,
                borderColor: theme.accent,
                opacity: (0.34 - index * 0.08) * artOpacity,
                right: -height * 0.34,
                top: -height * 0.28,
              }}
            />
          ))}
          <View
            style={{
              position: 'absolute',
              width: height * 1.25,
              height: 1,
              backgroundColor: theme.accent,
              opacity: 0.22 * artOpacity,
              left: -height * 0.28,
              top: height * 0.54,
              transform: [{ rotate: '-31deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.95,
              height: 1,
              backgroundColor: theme.accent,
              opacity: 0.14 * artOpacity,
              left: -height * 0.1,
              top: height * 0.66,
              transform: [{ rotate: '-31deg' }],
            }}
          />
          {stars}
        </View>
      );
    case 'fog':
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              width: height * 1.05,
              height: height * 0.3,
              borderRadius: height * 0.15,
              backgroundColor: theme.accent,
              opacity: 0.1 * artOpacity,
              right: -height * 0.3,
              top: height * 0.12,
              transform: [{ rotate: '-12deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 1.25,
              height: height * 0.22,
              borderRadius: height * 0.11,
              backgroundColor: theme.accent,
              opacity: 0.14 * artOpacity,
              left: -height * 0.35,
              top: height * 0.4,
              transform: [{ rotate: '9deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.3,
              height: height * 0.3,
              borderRadius: height * 0.15,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.3 * artOpacity,
              right: height * 0.18,
              top: height * 0.2,
            }}
          />
        </View>
      );
    case 'frame':
    default:
      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={{
              position: 'absolute',
              top: height * 0.07,
              left: height * 0.07,
              right: height * 0.07,
              bottom: height * 0.07,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.28 * artOpacity,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: height * 0.11,
              left: height * 0.11,
              right: height * 0.11,
              bottom: height * 0.11,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.12 * artOpacity,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: height * 0.7,
              height: height * 0.7,
              borderRadius: height * 0.35,
              borderWidth: 1,
              borderColor: theme.accent,
              opacity: 0.16 * artOpacity,
              right: -height * 0.3,
              top: -height * 0.28,
            }}
          />
        </View>
      );
  }
}

export function BookCover({ book, height, radius = 18, width, compact = false }: BookCoverProps) {
  const theme = getCoverTheme(book);
  const coverUrl = book.source === 'AI' ? resolveAssetUrl(book.coverUrl) : undefined;
  const coverWidth = height <= 120 ? 240 : height <= 200 ? 400 : 600;
  const customCoverUri = coverUrl
    ? `${coverUrl}${coverUrl.includes('?') ? '&' : '?'}w=${coverWidth}`
    : undefined;
  const monogram = coverMonogram(book.title, compact);
  const icon = COVER_ICONS[theme.key] as keyof typeof MaterialCommunityIcons.glyphMap;
  const titleSize = compact ? 12 : height >= 240 ? 26 : 18;
  const titleLineHeight = compact ? 15 : height >= 240 ? 33 : 23;
  const hasShadow = theme.key !== 'poetry';

  return (
    <View
      style={[
        styles.cover,
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: theme.background,
          padding: compact ? 10 : 16,
        },
      ]}
    >
      <LinearGradient
        colors={theme.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <CoverArtwork theme={theme} height={height} compact={compact} />
      {customCoverUri ? (
        <Image
          source={{ uri: customCoverUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
        />
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={
          theme.key === 'poetry'
            ? ['rgba(255, 250, 240, 0)', 'rgba(239, 228, 207, 0.72)', 'rgba(239, 228, 207, 0.98)']
            : ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.38)', 'rgba(0, 0, 0, 0.9)']
        }
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {customCoverUri ? null : (
        <Text
          pointerEvents="none"
          style={[
            styles.monogram,
            {
              color: theme.accent,
              fontSize: height * (compact ? 0.38 : 0.36),
              lineHeight: height * (compact ? 0.42 : 0.4),
              opacity: compact ? 0.14 : 0.17,
              right: compact ? -4 : 8,
              top: compact ? 4 : height * 0.08,
            },
          ]}
          numberOfLines={1}
        >
          {monogram}
        </Text>
      )}
      <View style={[styles.edge, { backgroundColor: theme.accent }]} />

      <View style={styles.content}>
        <View style={styles.topRow}>
          {compact || customCoverUri ? null : (
            <View style={styles.kickerRow}>
              <View style={[styles.kickerLine, { backgroundColor: theme.accent }]} />
              <Text style={[styles.kicker, { color: theme.accent }]} numberOfLines={1}>
                {theme.label}
              </Text>
            </View>
          )}
          {compact || customCoverUri ? null : (
            <View
              style={[
                styles.iconBadge,
                {
                  borderColor: theme.accent,
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                },
              ]}
            >
              <MaterialCommunityIcons name={icon} size={Math.max(15, height * 0.095)} color={theme.accent} />
            </View>
          )}
        </View>
        <View style={styles.bottom}>
          <Text
            style={[
              styles.title,
              {
                color: theme.text,
                fontSize: titleSize,
                lineHeight: titleLineHeight,
                textShadowColor: hasShadow ? 'rgba(0, 0, 0, 0.45)' : 'transparent',
              },
            ]}
            numberOfLines={compact ? 3 : 4}
          >
            {book.title}
          </Text>
          {compact || book.source === 'AI' ? null : (
            <Text style={[styles.author, { color: theme.muted }]} numberOfLines={1}>
              {book.authors[0] ?? '公版书'}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  edge: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    opacity: 0.8,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  monogram: {
    position: 'absolute',
    zIndex: 0,
    fontFamily: COVER_SERIF,
    fontWeight: '700',
    letterSpacing: -2,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kickerLine: {
    width: 16,
    height: 1,
    opacity: 0.9,
  },
  kicker: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    paddingRight: 4,
  },
  title: {
    color: '#ffffff',
    fontFamily: COVER_SERIF,
    fontWeight: '700',
    letterSpacing: 0.2,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  author: {
    marginTop: 6,
    fontSize: 10,
    letterSpacing: 0.4,
    opacity: 0.9,
  },
});
