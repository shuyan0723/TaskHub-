import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { postsApi } from '@/api/posts';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { getErrorMessage } from '@/utils/error';

export default function CirclePostCreateScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle) {
      setError('请填写帖子标题');
      return;
    }
    if (!trimmedContent) {
      setError('请填写帖子正文');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await postsApi.create({ title: trimmedTitle, content: trimmedContent });
      router.replace(`/circle/post/${created.id}`);
    } catch (err) {
      setError(getErrorMessage(err, '发布失败，请稍后再试'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '发布帖子',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.hint}>帖子会发布到圈子，所有书友都可以查看和评论。</Text>
          <TextInput
            mode="outlined"
            placeholder="标题"
            value={title}
            onChangeText={setTitle}
            disabled={submitting}
            maxLength={120}
            style={styles.titleInput}
            outlineColor={COLORS.border}
            activeOutlineColor={COLORS.primary}
          />
          <Text style={styles.contentLabel}>正文</Text>
          <TextInput
            mode="outlined"
            placeholder="分享你的读书笔记、书评、求书或者剧情讨论……"
            value={content}
            onChangeText={setContent}
            disabled={submitting}
            multiline
            maxLength={20000}
            style={styles.contentInput}
            contentStyle={styles.contentText}
            outlineColor={COLORS.border}
            activeOutlineColor={COLORS.primary}
            textAlignVertical="top"
          />
          <View style={styles.countRow}>
            <Text style={styles.countText}>{content.length} / 20000</Text>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button
            mode="contained"
            loading={submitting}
            disabled={submitting || !title.trim() || !content.trim()}
            onPress={() => {
              void handlePublish();
            }}
            style={styles.publishButton}
          >
            发布到圈子
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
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
  hint: {
    marginBottom: 12,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  titleInput: {
    backgroundColor: COLORS.surface,
    fontSize: 18,
  },
  contentLabel: {
    marginTop: 16,
    marginBottom: 8,
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  contentInput: {
    minHeight: 330,
    backgroundColor: COLORS.surface,
  },
  contentText: {
    minHeight: 290,
    lineHeight: 25,
    textAlignVertical: 'top',
  },
  countRow: {
    alignItems: 'flex-end',
    marginTop: 6,
  },
  countText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  error: {
    marginTop: 12,
    color: COLORS.danger,
  },
  publishButton: {
    marginTop: 18,
    borderRadius: 12,
  },
});
