import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { Button, IconButton, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { circleApi } from '@/api/circle';
import { CircleAvatar } from '@/components/circle/CircleAvatar';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { CirclePost } from '@/types/circle';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

const PAGE_SIZE = 20;

const POST_PALETTES: [string, string][] = [
  ['#1d4ed8', '#6d28d9'],
  ['#0f766e', '#0ea5e9'],
  ['#9a3412', '#be185d'],
  ['#4338ca', '#0e7490'],
  ['#065f46', '#0d9488'],
  ['#6d28d9', '#db2777'],
];

function coverHeightFor(post: CirclePost): number {
  return 142 + (Math.abs(post.id) % 3) * 26;
}

export default function CircleScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [posts, setPosts] = useState<CirclePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const loadedOnce = useRef(false);
  const requestSeq = useRef(0);

  const loadFirst = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    const seq = ++requestSeq.current;
    setError(null);
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    }
    try {
      const data = await circleApi.listPosts({ page: 0, size: PAGE_SIZE });
      if (seq !== requestSeq.current) {
        return;
      }
      setPosts(data.content);
      setPage(data.page);
      setTotal(data.totalElements);
      setHasMore(data.page + 1 < data.totalPages);
      loadedOnce.current = true;
    } catch (err) {
      if (seq === requestSeq.current) {
        setError(getErrorMessage(err, '加载圈子失败'));
      }
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFirst(loadedOnce.current ? 'silent' : 'initial');
    }, [loadFirst]),
  );

  async function loadMore() {
    if (loadingMore || !hasMore) {
      return;
    }
    const seq = requestSeq.current;
    setLoadingMore(true);
    try {
      const data = await circleApi.listPosts({ page: page + 1, size: PAGE_SIZE });
      if (seq !== requestSeq.current) {
        return;
      }
      setPosts((previous) => {
        const existing = new Set(previous.map((entry) => entry.id));
        return [...previous, ...data.content.filter((entry) => !existing.has(entry.id))];
      });
      setPage(data.page);
      setTotal(data.totalElements);
      setHasMore(data.page + 1 < data.totalPages);
    } catch (err) {
      if (seq === requestSeq.current) {
        showMessage('加载更多失败', getErrorMessage(err, '请稍后再试'));
      }
    } finally {
      setLoadingMore(false);
    }
  }

  const columns = useMemo(() => {
    const left: CirclePost[] = [];
    const right: CirclePost[] = [];
    let leftHeight = 0;
    let rightHeight = 0;
    for (const post of posts) {
      const estimated = coverHeightFor(post) + 128;
      if (leftHeight <= rightHeight) {
        left.push(post);
        leftHeight += estimated;
      } else {
        right.push(post);
        rightHeight += estimated;
      }
    }
    return { left, right };
  }, [posts]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '圈子',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
          headerRight: () => (
            <IconButton
              icon="plus"
              iconColor="#ffffff"
              accessibilityLabel="发布帖子"
              onPress={() => router.push('/circle/post-create')}
            />
          ),
        }}
      />
      {loading && posts.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error && posts.length === 0 ? (
        <View style={styles.center}>
          <Text variant="titleMedium" style={styles.stateTitle}>圈子加载失败</Text>
          <Text variant="bodySmall" style={styles.stateText}>{error}</Text>
          <Button
            mode="contained"
            onPress={() => {
              void loadFirst('initial');
            }}
          >
            重试
          </Button>
        </View>
      ) : (
        <ScrollView
          style={styles.screen}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void loadFirst('refresh');
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          <Pressable
            onPress={() => router.push('/circle/post-create')}
            accessibilityRole="button"
            accessibilityLabel="发布帖子"
            style={({ pressed }) => [styles.composerCard, pressed && styles.pressed]}
          >
            <View style={styles.composerIcon}>
              <MaterialCommunityIcons name="pencil-plus" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.composerTextWrap}>
              <Text style={styles.composerTitle}>分享你的读书灵感</Text>
              <Text style={styles.composerSubtitle} numberOfLines={1}>
                发帖、聊剧情、推荐好书…
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </Pressable>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>最新帖子</Text>
            {posts.length > 0 ? <Text style={styles.sectionCount}>共 {total} 篇</Text> : null}
          </View>

          {posts.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons
                name="account-group-outline"
                size={48}
                color={COLORS.textMuted}
              />
              <Text variant="titleMedium" style={styles.emptyTitle}>圈子里还没有帖子</Text>
              <Text variant="bodySmall" style={styles.emptyText}>
                来发第一篇读书帖子，和书友聊聊最近读到的书。
              </Text>
              <Button
                mode="contained"
                icon="pencil-plus"
                onPress={() => router.push('/circle/post-create')}
              >
                发帖
              </Button>
            </View>
          ) : (
            <View style={styles.columns}>
              <View style={styles.column}>
                {columns.left.map((post) => (
                  <CirclePostCard
                    key={post.id}
                    post={post}
                    onPress={() => router.push(`/circle/post/${post.id}`)}
                  />
                ))}
              </View>
              <View style={styles.column}>
                {columns.right.map((post) => (
                  <CirclePostCard
                    key={post.id}
                    post={post}
                    onPress={() => router.push(`/circle/post/${post.id}`)}
                  />
                ))}
              </View>
            </View>
          )}

          {loadingMore ? (
            <View style={styles.footer}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : hasMore ? (
            <Button
              mode="outlined"
              onPress={() => {
                void loadMore();
              }}
              style={styles.loadMore}
            >
              加载更多
            </Button>
          ) : posts.length > 0 ? (
            <Text style={styles.endText}>已经到底啦</Text>
          ) : null}
        </ScrollView>
      )}
    </>
  );
}

function CirclePostCard({ post, onPress }: { post: CirclePost; onPress: () => void }) {
  const styles = useThemedStyles(baseStyles);
  const palette = POST_PALETTES[Math.abs(post.id) % POST_PALETTES.length] ?? POST_PALETTES[0];
  const excerpt = post.content.replace(/\s+/g, ' ').trim();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`查看帖子《${post.title}》`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={palette}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.cover, { height: coverHeightFor(post) }]}
      >
        <MaterialCommunityIcons
          name="book-open-page-variant-outline"
          size={72}
          color="rgba(255,255,255,0.16)"
          style={styles.coverIcon}
        />
        <View style={styles.coverTag}>
          <Text style={styles.coverTagText}>圈子</Text>
        </View>
        <Text style={styles.coverTitle} numberOfLines={3}>
          {post.title}
        </Text>
      </LinearGradient>
      <View style={styles.cardBody}>
        <Text style={styles.excerpt} numberOfLines={2}>
          {excerpt || '点击查看帖子详情'}
        </Text>
        <View style={styles.metaRow}>
          <CircleAvatar name={post.authorName} uri={post.authorAvatarUrl} size={20} />
          <Text style={styles.authorName} numberOfLines={1}>
            {post.authorName}
          </Text>
          <View style={styles.commentMeta}>
            <MaterialCommunityIcons name="comment-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.commentCount}>{post.commentCount}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: COLORS.background,
  },
  stateTitle: {
    color: COLORS.text,
    fontWeight: '700',
  },
  stateText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  composerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginBottom: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  composerIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#dbeafe',
  },
  composerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  composerTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  composerSubtitle: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  pressed: {
    opacity: 0.85,
  },
  errorBanner: {
    marginBottom: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecdd3',
    backgroundColor: '#fff1f2',
  },
  errorBannerText: {
    color: COLORS.danger,
    fontSize: 12,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionCount: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  columns: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
  },
  card: {
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  cover: {
    padding: 12,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  coverIcon: {
    position: 'absolute',
    right: 8,
    bottom: 6,
  },
  coverTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  coverTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  coverTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 23,
  },
  cardBody: {
    padding: 10,
  },
  excerpt: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  authorName: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  commentCount: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    marginTop: 12,
    color: COLORS.text,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 6,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 8,
  },
  loadMore: {
    marginTop: 4,
    marginBottom: 8,
  },
  endText: {
    paddingVertical: 12,
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 11,
  },
});
