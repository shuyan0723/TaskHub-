import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { BookCard, coverHeightFor } from '@/components/BookCard';
import { useHomeBooks } from '@/hooks/useHomeBooks';
import { COLORS } from '@/theme';
import type { Book } from '@/types/book';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    items,
    totalElements,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refresh,
  } = useHomeBooks();

  const displayName = user?.nickname || user?.username || '读者';

  const { left, right } = useMemo(() => {
    const leftColumn: Book[] = [];
    const rightColumn: Book[] = [];
    let leftHeight = 0;
    let rightHeight = 0;
    for (const book of items) {
      const estimatedHeight = coverHeightFor(book) + 112;
      if (leftHeight <= rightHeight) {
        leftColumn.push(book);
        leftHeight += estimatedHeight;
      } else {
        rightColumn.push(book);
        rightHeight += estimatedHeight;
      }
    }
    return { left: leftColumn, right: rightColumn };
  }, [items]);

  function handleBookPress(book: Book) {
    router.push(`/book/${book.id}`);
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
        <View style={styles.headerText}>
          <Text variant="headlineMedium" style={styles.brand}>
            BookHub
          </Text>
          <Text variant="bodySmall" style={styles.greeting}>
            你好，{displayName}。今天想读点什么？
          </Text>
        </View>
        <View style={styles.brandMark}>
          <MaterialCommunityIcons name="book-open-page-variant-outline" size={24} color={COLORS.primary} />
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text variant="bodySmall" style={styles.loadingText}>
            正在为你去书架上找书…
          </Text>
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书籍加载失败</Text>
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
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium">书架还是空的</Text>
          <Text variant="bodySmall" style={styles.errorText}>
            稍后再来，或者下拉刷新试试。
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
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
          onScroll={({ nativeEvent }) => {
            const nearEnd =
              nativeEvent.contentOffset.y + nativeEvent.layoutMeasurement.height
              >= nativeEvent.contentSize.height - 500;
            if (nearEnd) {
              void loadMore();
            }
          }}
          scrollEventThrottle={250}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText} numberOfLines={2}>
                {error}
              </Text>
              <Button
                compact
                onPress={() => {
                  void refresh();
                }}
              >
                重试
              </Button>
            </View>
          ) : null}

          <View style={styles.sectionHeader}>
            <View>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                为你推荐
              </Text>
              <Text variant="bodySmall" style={styles.sectionSubtitle}>
                公版书 · 共 {totalElements} 本
              </Text>
            </View>
            <MaterialCommunityIcons name="star-four-points-outline" size={20} color="#d97706" />
          </View>

          <View style={styles.columns}>
            <View style={styles.column}>
              {left.map((book) => (
                <BookCard key={book.id} book={book} onPress={handleBookPress} />
              ))}
            </View>
            <View style={styles.column}>
              {right.map((book) => (
                <BookCard key={book.id} book={book} onPress={handleBookPress} />
              ))}
            </View>
          </View>

          {loadingMore ? (
            <ActivityIndicator style={styles.footerLoader} color={COLORS.primary} />
          ) : !hasMore ? (
            <Text variant="bodySmall" style={styles.endText}>
              已经到底了，共 {totalElements} 本
            </Text>
          ) : null}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: COLORS.background,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  brand: {
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  greeting: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
    paddingLeft: 12,
    borderRadius: 12,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  errorBannerText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionSubtitle: {
    marginTop: 3,
    color: COLORS.textMuted,
  },
  columns: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
  },
  footerLoader: {
    marginVertical: 16,
  },
  endText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    marginTop: 10,
    marginBottom: 8,
  },
});
