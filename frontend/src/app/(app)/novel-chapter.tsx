import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { novelsApi } from '@/api/novels';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import {
  CHAPTER_STATUS_LABELS,
  formatNovelNumber,
  type ChapterInput,
  type ChapterStatus,
} from '@/types/novel';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

export default function NovelChapterEditorScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const rawNovelId = Array.isArray(params.novelId) ? params.novelId[0] : params.novelId;
  const rawChapterId = Array.isArray(params.chapterId) ? params.chapterId[0] : params.chapterId;
  const novelId = Number(rawNovelId);
  const chapterId = rawChapterId ? Number(rawChapterId) : null;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [chapterStatus, setChapterStatus] = useState<ChapterStatus>('DRAFT');
  const [loading, setLoading] = useState(Boolean(chapterId));
  const [saving, setSaving] = useState<ChapterStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!Number.isFinite(novelId) || novelId <= 0) {
        setLoading(false);
        setError('小说不存在');
        return;
      }
      if (!chapterId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await novelsApi.chapter(novelId, chapterId);
        if (!active) {
          return;
        }
        setTitle(data.title);
        setContent(data.content);
        setChapterStatus(data.status);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, '加载章节失败'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [novelId, chapterId]);

  const wordCount = content.replace(/[\s\u3000]+/g, '').length;

  async function handleSave(status: ChapterStatus) {
    if (saving) {
      return;
    }
    if (!title.trim()) {
      showMessage('保存失败', '请输入章节标题');
      return;
    }
    if (status === 'PUBLISHED' && !content.trim()) {
      showMessage('保存失败', '发布章节前请先写点正文');
      return;
    }
    setSaving(status);
    try {
      const input: ChapterInput = {
        title: title.trim(),
        content,
        status,
      };
      if (chapterId) {
        await novelsApi.updateChapter(novelId, chapterId, input);
      } else {
        await novelsApi.createChapter(novelId, input);
      }
      showMessage(status === 'PUBLISHED' ? '章节已发布' : '草稿已保存');
      router.back();
    } catch (err) {
      showMessage('保存失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setSaving(null);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: chapterId ? '编辑章节' : '写新章节',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={styles.screen}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
        ) : error ? (
          <View style={styles.stateBox}>
            <Text variant="titleMedium">章节加载失败</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Button mode="contained" onPress={() => router.back()}>
              返回
            </Button>
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 32 },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <Card style={styles.card} mode="outlined">
              <Card.Content>
                <View style={styles.statusRow}>
                  <Text style={styles.statusText}>
                    当前状态：{CHAPTER_STATUS_LABELS[chapterStatus]}
                  </Text>
                  <Text style={styles.wordCount}>
                    {formatNovelNumber(wordCount)} 字
                  </Text>
                </View>
                <TextInput
                  label="章节标题"
                  value={title}
                  onChangeText={setTitle}
                  mode="outlined"
                  maxLength={120}
                  style={styles.titleInput}
                  disabled={saving !== null}
                />
                <TextInput
                  label="章节正文"
                  value={content}
                  onChangeText={setContent}
                  mode="outlined"
                  multiline
                  numberOfLines={18}
                  maxLength={100000}
                  placeholder="在这里写下你的故事…"
                  style={styles.contentInput}
                  disabled={saving !== null}
                />
                <Text style={styles.hint}>
                  保存草稿后只有你自己能看到；发布章节后，读者可以在小说广场读到这一章。
                </Text>
              </Card.Content>
            </Card>

            <View style={styles.actions}>
              <Button
                mode="outlined"
                onPress={() => {
                  void handleSave('DRAFT');
                }}
                loading={saving === 'DRAFT'}
                disabled={saving !== null}
                style={styles.actionButton}
              >
                保存草稿
              </Button>
              <Button
                mode="contained"
                onPress={() => {
                  void handleSave('PUBLISHED');
                }}
                loading={saving === 'PUBLISHED'}
                disabled={saving !== null}
                style={styles.actionButton}
              >
                发布章节
              </Button>
            </View>
          </ScrollView>
        )}
      </View>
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
  card: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  wordCount: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  titleInput: {
    marginTop: 4,
    backgroundColor: '#ffffff',
  },
  contentInput: {
    marginTop: 12,
    minHeight: 320,
    backgroundColor: '#ffffff',
  },
  hint: {
    marginTop: 10,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
});
