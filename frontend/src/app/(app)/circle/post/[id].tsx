import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { circleApi } from '@/api/circle';
import { CircleAvatar } from '@/components/circle/CircleAvatar';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import type { CircleComment, CirclePost } from '@/types/circle';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diff = Date.now() - date.getTime();
  if (diff >= 0 && diff < 60_000) {
    return '刚刚';
  }
  if (diff >= 0 && diff < 3_600_000) {
    return `${Math.floor(diff / 60_000)} 分钟前`;
  }
  if (diff >= 0 && diff < 86_400_000) {
    return `${Math.floor(diff / 3_600_000)} 小时前`;
  }
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CirclePostDetailScreen() {
  const styles = useThemedStyles(baseStyles);
  const params = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const postId = Number(params.id);
  const [post, setPost] = useState<CirclePost | null>(null);
  const [comments, setComments] = useState<CircleComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadedOnce = useRef(false);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent') => {
      if (!Number.isFinite(postId) || postId <= 0) {
        setError('帖子不存在');
        setLoading(false);
        return;
      }
      if (mode === 'initial') {
        setLoading(true);
      } else if (mode === 'refresh') {
        setRefreshing(true);
      }
      setError(null);
      try {
        const [postData, commentData] = await Promise.all([
          circleApi.getPost(postId),
          circleApi.listComments(postId),
        ]);
        setPost(postData);
        setComments(commentData);
        loadedOnce.current = true;
      } catch (err) {
        setError(getErrorMessage(err, '加载帖子失败'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [postId],
  );

  useFocusEffect(
    useCallback(() => {
      void load(loadedOnce.current ? 'silent' : 'initial');
    }, [load]),
  );

  async function handleSend() {
    const content = commentText.trim();
    if (!content || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const comment = await circleApi.addComment(postId, content);
      setComments((previous) => [...previous, comment]);
      setPost((previous) =>
        previous ? { ...previous, commentCount: previous.commentCount + 1 } : previous,
      );
      setCommentText('');
    } catch (err) {
      showMessage('评论失败', getErrorMessage(err, '请稍后再试'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '帖子详情',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading && !post ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : error && !post ? (
          <View style={styles.center}>
            <Text variant="titleMedium" style={styles.stateTitle}>帖子加载失败</Text>
            <Text variant="bodySmall" style={styles.stateText}>{error}</Text>
            <Button
              mode="contained"
              onPress={() => {
                void load('initial');
              }}
            >
              重试
            </Button>
          </View>
        ) : post ? (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    void load('refresh');
                  }}
                  colors={[COLORS.primary]}
                  tintColor={COLORS.primary}
                />
              }
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.postCard}>
                <View style={styles.authorRow}>
                  <CircleAvatar name={post.authorName} uri={post.authorAvatarUrl} size={40} />
                  <View style={styles.authorInfo}>
                    <Text style={styles.authorName} numberOfLines={1}>
                      {post.authorName}
                    </Text>
                    <Text style={styles.time}>{formatTime(post.createdAt)}</Text>
                  </View>
                </View>
                <Text style={styles.title}>{post.title}</Text>
                <Text style={styles.body}>{post.content}</Text>
                <View style={styles.postMetaRow}>
                  <MaterialCommunityIcons
                    name="comment-outline"
                    size={15}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.metaText}>{post.commentCount} 条评论</Text>
                </View>
              </View>

              <View style={styles.commentsHeader}>
                <Text style={styles.commentsTitle}>评论</Text>
                <Text style={styles.commentsCount}>{comments.length}</Text>
              </View>

              {error ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{error}</Text>
                </View>
              ) : null}

              {comments.length === 0 ? (
                <View style={styles.emptyComments}>
                  <MaterialCommunityIcons
                    name="comment-text-outline"
                    size={30}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.emptyText}>还没有评论，来说两句吧</Text>
                </View>
              ) : (
                comments.map((comment) => (
                  <View key={comment.id} style={styles.commentRow}>
                    <CircleAvatar
                      name={comment.authorName}
                      uri={comment.authorAvatarUrl}
                      size={30}
                    />
                    <View style={styles.commentBody}>
                      <View style={styles.commentHead}>
                        <Text style={styles.commentAuthor} numberOfLines={1}>
                          {comment.authorName}
                        </Text>
                        <Text style={styles.commentTime}>{formatTime(comment.createdAt)}</Text>
                      </View>
                      <Text style={styles.commentContent}>{comment.content}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={[styles.commentBar, { paddingBottom: insets.bottom + 8 }]}>
              <TextInput
                mode="outlined"
                placeholder="写评论…"
                value={commentText}
                onChangeText={setCommentText}
                disabled={submitting}
                multiline
                maxLength={500}
                style={styles.commentInput}
                contentStyle={styles.commentInputContent}
                outlineColor={COLORS.border}
                activeOutlineColor={COLORS.primary}
              />
              <Button
                mode="contained"
                loading={submitting}
                disabled={submitting || !commentText.trim()}
                onPress={() => {
                  void handleSend();
                }}
                style={styles.sendButton}
                accessibilityLabel="发送评论"
              >
                发送
              </Button>
            </View>
          </>
        ) : null}
      </KeyboardAvoidingView>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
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
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 20,
  },
  postCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorInfo: {
    flex: 1,
    minWidth: 0,
  },
  authorName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  time: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  title: {
    marginTop: 14,
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 28,
  },
  body: {
    marginTop: 10,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 25,
  },
  postMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 14,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 18,
    marginBottom: 10,
  },
  commentsTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  commentsCount: {
    color: COLORS.textMuted,
    fontSize: 12,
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
  emptyComments: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyText: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  commentRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  commentBody: {
    flex: 1,
    minWidth: 0,
  },
  commentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  commentAuthor: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  commentTime: {
    color: COLORS.textMuted,
    fontSize: 10,
  },
  commentContent: {
    marginTop: 5,
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 21,
  },
  commentBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  commentInput: {
    flex: 1,
    maxHeight: 110,
    backgroundColor: COLORS.surface,
  },
  commentInputContent: {
    minHeight: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  sendButton: {
    borderRadius: 10,
  },
});
