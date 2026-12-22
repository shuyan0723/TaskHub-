import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/BookCover';
import { useBooklistPreviews } from '@/hooks/useBooklistPreviews';
import { COLORS } from '@/theme';

export default function BooklistsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { previews, loading, refreshing, error, refresh } = useBooklistPreviews();

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 22 }]}>
        <Text variant="headlineMedium" style={styles.title}>
          书单
        </Text>
        <Text variant="bodySmall" style={styles.subtitle}>
          从公版书里，挑一些值得读的主题
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text variant="bodySmall" style={styles.loadingText}>
            正在整理书单…
          </Text>
        </View>
      ) : error && previews.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书单加载失败</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            {error}
          </Text>
          <Button
            mode="contained"
            onPress={() => {
              void refresh();
            }}
          >
            重试
          </Button>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void refresh();
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {previews.map(({ category, books, total }) => (
            <Pressable
              key={category.key}
              onPress={() => router.push(`/category/${category.key}`)}
              accessibilityRole="button"
              accessibilityLabel={`查看${category.label}书单`}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconBox, { backgroundColor: category.tint }]}>
                  <MaterialCommunityIcons name={category.icon} size={22} color={category.color} />
                </View>
                <View style={styles.cardHeaderText}>
                  <Text variant="titleMedium" style={styles.cardTitle}>
                    {category.label}
                  </Text>
                  <Text variant="bodySmall" style={styles.cardDescription}>
                    {category.description}
                  </Text>
                </View>
                <Text variant="labelSmall" style={styles.count}>
                  {total} 本
                </Text>
              </View>

              <View style={styles.covers}>
                {books.map((book) => (
                  <BookCover
                    key={book.id}
                    book={book}
                    width={78}
                    height={108}
                    radius={10}
                    compact
                  />
                ))}
                {books.length === 0 ? (
                  <Text variant="bodySmall" style={styles.emptyPreview}>
                    这个主题暂时还没有书
                  </Text>
                ) : null}
              </View>

              <View style={styles.cardFooter}>
                <Text variant="labelLarge" style={{ color: category.color }}>
                  查看书单
                </Text>
                <MaterialCommunityIcons name="arrow-right" size={18} color={category.color} />
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  title: {
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textMuted,
  },
  errorText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 14,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  pressed: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  cardDescription: {
    marginTop: 2,
    color: COLORS.textMuted,
  },
  count: {
    color: COLORS.textMuted,
  },
  covers: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  emptyPreview: {
    color: COLORS.textMuted,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 12,
  },
});
