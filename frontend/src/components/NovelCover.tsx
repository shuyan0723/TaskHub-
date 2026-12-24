import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from 'react-native-paper';

import { getNovelCoverColors } from '@/types/novel';

interface NovelCoverProps {
  title: string;
  coverColor?: string | null;
  width?: number;
  height?: number;
  borderRadius?: number;
  fontSize?: number;
}

export function NovelCover({
  title,
  coverColor,
  width = 72,
  height = 96,
  borderRadius = 10,
  fontSize = 24,
}: NovelCoverProps) {
  const colors = getNovelCoverColors(coverColor);
  const initial = title.trim().slice(0, 1) || '书';
  const iconSize = Math.max(12, Math.round(Math.min(width, height) * 0.26));

  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.cover, { width, height, borderRadius }]}
    >
      <View style={[styles.decorCircle, { width: width * 0.9, height: width * 0.9 }]} />
      <MaterialCommunityIcons
        name="book-open-page-variant-outline"
        size={iconSize}
        color="rgba(255,255,255,0.85)"
      />
      <Text style={[styles.initial, { fontSize }]}>{initial}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  cover: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#1e293b',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  decorCircle: {
    position: 'absolute',
    right: -18,
    top: -18,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  initial: {
    marginTop: 6,
    color: '#ffffff',
    fontWeight: '800',
  },
});
