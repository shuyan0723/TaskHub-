import React from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { resolveAssetUrl } from '@/api/http';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

interface CircleAvatarProps {
  name: string;
  uri: string | null;
  size?: number;
}

export function CircleAvatar({ name, uri, size = 28 }: CircleAvatarProps) {
  const styles = useThemedStyles(baseStyles);
  const resolved = resolveAssetUrl(uri);
  const initial = name.trim().slice(0, 1).toUpperCase() || '读';
  if (resolved) {
    return (
      <Image
        source={{ uri: resolved }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: COLORS.border,
        }}
        contentFit="cover"
      />
    );
  }
  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.initial, { fontSize: Math.max(10, Math.round(size * 0.42)) }]}>
        {initial}
      </Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  initial: {
    color: '#ffffff',
    fontWeight: '800',
  },
});
