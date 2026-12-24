import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { novelsApi } from '@/api/novels';
import { NovelCover } from '@/components/NovelCover';
import { NovelFormModal } from '@/components/NovelFormModal';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import {
  CHAPTER_STATUS_LABELS,
  formatNovelNumber,
  NOVEL_STATUS_LABELS,
  type ChapterSummary,
  type NovelDetail,
} from '@/types/novel';
import { confirmAction, showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function NovelDetailScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const novelId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const [detail, setDetail] = useState<NovelDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editVisible, setEditVisible] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const loadedOnce = useRef(false);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent') => {
      if (!Number.isFinite(novelId) || novelId <= 0) {
        setLoading(false);
        setError('小说不存在');
        return;
      }
      setError(null);
      if (mode === 'initial') {
        setLoading(true);
      } else if (mode === 'refresh') {
        setRefreshing(true);
      }
      try {
        const data = await novelsApi.detail(novelId);
        setDetail(data);
        loadedOnce.current = true;
      } catch (err) {
        setError(getErrorMessage(err, '加载小说失败'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [novelId],
  );

  useFocusEffect(
    useCallback(() => {
      void load(loadedOnce.current ? 'silent' : 'initial');
    }, [load]),
  );

  async function handleToggleLike() {
    if (!detail || likeLoading || detail.novel.ownedByMe) {
      return;
    }
    setLikeLoading(true);
    try {
      const summary = await novelsApi.toggleLike(detail.novel.id);
      setDetail((prev) => (prev ? { ...prev, novel: summary } : prev));
    } catch (err) {
      showMessage('操作失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setLikeLoading(false);
    }
  }

  function handleDeleteChapter(chapter: ChapterSummary) {
    if (!detail) {
      return;
    }
    confirmAction('删除章节', `确定删除「${chapter.title}」吗？删除后无法恢复。`, '删除', async () => {
      try {
        await novelsApi.removeChapter(detail.novel.id, chapter.id);
        await load('silent');
        showMessage('章节已删除');
      } catch (err) {
        showMessage('删除章节失败', getErrorMessage(err, '请稍后重试'));
      }
    });
  }

  function handleDeleteNovel() {
    if (!detail || deleting) {
      return;
    }
    confirmAction(
      '删除作品',
      `确定删除《${detail.novel.title}》吗？所有章节和点赞记录也会一起删除。`,
      '删除',
      async () => {
        setDeleting(true);
        try {
          await novelsApi.remove(detail.novel.id);
          showMessage('作品已删除');
          router.replace('/my-novels');
        } catch (err) {
          showMessage('删除作品失败', getErrorMessage(err, '请稍后重试'));
        } finally {
          setDeleting(false);
        }
      },
    );
  }

  function openChapterForRead(chapterId: number) {
    if (!detail) {
      return;
    }
    router.push(`/novel-read?novelId=${detail.novel.id}&chapterId=${chapterId}`);
  }

  function openChapterForEdit(chapterId?: number) {
    if (!detail) {
      return;
    }
    const suffix = chapterId ? `&chapterId=${chapterId}` : '';
    router.push(`/novel-chapter?novelId=${detail.novel.id}${suffix}`);
  }

  const novel = detail?.novel;
  const owner = novel?.ownedByMe ?? false;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: novel?.title || '小说详情',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        {loading && !detail ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : error && !detail ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">小说加载失败</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Button
              mode="contained"
              onPress={() => {
                void load('initial');
              }}
            >
              重试
            </Button>
            <Button mode="text" onPress={() => router.back()} style={styles.backButton}>
              返回
            </Button>
          </View>
        ) : !detail || !novel ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">小说不存在</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 36 },
            ]}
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
          >
            <Card style={styles.heroCard} mode="outlined">
              <Card.Content style={styles.heroContent}>
                <NovelCover
                  title={novel.title}
                  coverColor={novel.coverColor}
                  width={92}
                  height={124}
                  borderRadius={12}
                  fontSize={32}
                />
                <View style={styles.heroInfo}>
                  <Text variant="titleLarge" style={styles.heroTitle}>
                    {novel.title}
                  </Text>
                  <Text style={styles.heroAuthor}>作者：{novel.authorName}</Text>
                  <View style={styles.heroTags}>
                    <Text style={styles.heroTag}>{novel.genre}</Text>
                    <Text style={styles.heroTag}>{NOVEL_STATUS_LABELS[novel.status]}</Text>
                  </View>
                  <Text style={styles.heroUpdated}>
                    最近更新：{dayjs(novel.updatedAt).format('YYYY-MM-DD HH:mm')}
                  </Text>
                </View>
              </Card.Content>
            </Card>

            <Card style={styles.card} mode="outlined">
              <Card.Content style={styles.statsContent}>
                <View style={styles.heatBox}>
                  <MaterialCommunityIcons name="fire" size={22} color="#f97316" />
                  <Text style={styles.heatValue}>{formatNovelNumber(novel.heat)}</Text>
                  <Text style={styles.heatLabel}>作品热度</Text>
                </View>
                <View style={styles.miniStats}>
                  <View style={styles.miniStat}>
                    <Text style={styles.miniValue}>{formatNovelNumber(novel.viewCount)}</Text>
                    <Text style={styles.miniLabel}>浏览</Text>
                  </View>
                  <View style={styles.miniStat}>
                    <Text style={styles.miniValue}>{formatNovelNumber(novel.likeCount)}</Text>
                    <Text style={styles.miniLabel}>点赞</Text>
                  </View>
                  <View style={styles.miniStat}>
                    <Text style={styles.miniValue}>{novel.chapterCount}</Text>
                    <Text style={styles.miniLabel}>章节</Text>
                  </View>
                  <View style={styles.miniStat}>
                    <Text style={styles.miniValue}>{formatNovelNumber(novel.wordCount)}</Text>
                    <Text style={styles.miniLabel}>字数</Text>
                  </View>
                </View>
              </Card.Content>
            </Card>

            <Card style={styles.card} mode="outlined">
              <Card.Content>
                <Text variant="titleSmall" style={styles.sectionTitle}>
                  作品简介
                </Text>
                <Text style={styles.synopsisText}>
                  {novel.synopsis || '作者还没有填写作品简介。'}
                </Text>
              </Card.Content>
            </Card>

            {owner ? (
              <View style={styles.actionRow}>
                <Button
                  mode="outlined"
                  icon="pencil-outline"
                  onPress={() => setEditVisible(true)}
                  style={styles.actionButton}
                >
                  编辑作品
                </Button>
                <Button
                  mode="contained"
                  icon="plus"
                  onPress={() => openChapterForEdit()}
                  style={styles.actionButton}
                >
                  写新章节
                </Button>
              </View>
            ) : (
              <Button
                mode={novel.likedByMe ? 'contained' : 'outlined'}
                icon={novel.likedByMe ? 'heart' : 'heart-outline'}
                onPress={() => {
                  void handleToggleLike();
                }}
                loading={likeLoading}
                disabled={likeLoading}
                style={styles.likeButton}
              >
                {novel.likedByMe ? `已喜欢 · ${novel.likeCount}` : `喜欢 · ${novel.likeCount}`}
              </Button>
            )}

            <View style={styles.chapterHeader}>
              <Text style={styles.sectionTitle}>章节列表 · {detail.chapters.length}</Text>
              {owner && detail.chapters.length > 0 ? (
                <Button
                  mode="text"
                  compact
                  icon="eye-outline"
                  onPress={() => openChapterForRead(detail.chapters[0].id)}
                >
                  预览阅读
                </Button>
              ) : null}
            </View>

            {detail.chapters.length === 0 ? (
              <Card style={styles.card} mode="outlined">
                <Card.Content style={styles.emptyChapters}>
                  <MaterialCommunityIcons
                    name="book-open-page-variant-outline"
                    size={32}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.emptyText}>
                    {owner
                      ? '还没有章节，点击「写新章节」开始创作吧。'
                      : '作者还没有发布任何章节。'}
                  </Text>
                </Card.Content>
              </Card>
            ) : (
              detail.chapters.map((chapter) => (
                <View key={chapter.id} style={styles.chapterRow}>
                  <Pressable
                    style={styles.chapterMain}
                    onPress={() =>
                      owner
                        ? openChapterForEdit(chapter.id)
                        : openChapterForRead(chapter.id)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`${chapter.title}，${CHAPTER_STATUS_LABELS[chapter.status]}`}
                  >
                    <Text style={styles.chapterIndex}>第 {chapter.chapterIndex + 1} 章</Text>
                    <Text style={styles.chapterTitle} numberOfLines={1}>
                      {chapter.title}
                    </Text>
                    <Text style={styles.chapterMeta}>
                      {CHAPTER_STATUS_LABELS[chapter.status]} · {formatNovelNumber(chapter.wordCount)} 字
                    </Text>
                  </Pressable>
                  <View style={styles.chapterActions}>
                    <Pressable
                      onPress={() => openChapterForRead(chapter.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`阅读${chapter.title}`}
                      style={styles.iconButton}
                    >
                      <MaterialCommunityIcons
                        name="eye-outline"
                        size={20}
                        color={COLORS.textMuted}
                      />
                    </Pressable>
                    {owner ? (
                      <>
                        <Pressable
                          onPress={() => openChapterForEdit(chapter.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`编辑${chapter.title}`}
                          style={styles.iconButton}
                        >
                          <MaterialCommunityIcons
                            name="pencil-outline"
                            size={20}
                            color={COLORS.primary}
                          />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDeleteChapter(chapter)}
                          accessibilityRole="button"
                          accessibilityLabel={`删除${chapter.title}`}
                          style={styles.iconButton}
                        >
                          <MaterialCommunityIcons
                            name="trash-can-outline"
                            size={20}
                            color={COLORS.danger}
                          />
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                </View>
              ))
            )}

            {owner ? (
              <Button
                mode="text"
                icon="trash-can-outline"
                onPress={handleDeleteNovel}
                loading={deleting}
                disabled={deleting}
                style={styles.deleteButton}
              >
                删除作品
              </Button>
            ) : null}
          </ScrollView>
        )}
      </View>

      {detail ? (
        <NovelFormModal
          visible={editVisible}
          mode="edit"
          initial={detail.novel}
          onClose={() => setEditVisible(false)}
          onSaved={(updated) => {
            setEditVisible(false);
            setDetail((prev) => (prev ? { ...prev, novel: updated } : prev));
            showMessage('作品信息已保存');
          }}
        />
      ) : null}
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  loader: {
    marginTop: 80,
  },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  stateText: {
    marginTop: 8,
    marginBottom: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 6,
  },
  heroCard: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 18,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  heroInfo: {
    flex: 1,
    marginLeft: 16,
  },
  heroTitle: {
    color: COLORS.text,
    fontWeight: '800',
  },
  heroAuthor: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  heroTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  heroTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#eff6ff',
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  heroUpdated: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  card: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  statsContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heatBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 16,
    marginRight: 16,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  heatValue: {
    marginTop: 4,
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  heatLabel: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  miniStats: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  miniStat: {
    width: '50%',
    paddingVertical: 4,
  },
  miniValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  miniLabel: {
    marginTop: 1,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  sectionTitle: {
    color: COLORS.text,
    fontWeight: '700',
  },
  synopsisText: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  actionButton: {
    flex: 1,
  },
  likeButton: {
    marginBottom: 6,
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 4,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chapterMain: {
    flex: 1,
  },
  chapterIndex: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  chapterTitle: {
    marginTop: 3,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  chapterMeta: {
    marginTop: 3,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  chapterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChapters: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  deleteButton: {
    marginTop: 20,
  },
});
