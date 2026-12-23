import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { postsApi } from '@/api/posts';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { getErrorMessage } from '@/utils/error';

export default function PostCreateScreen() {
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
      await postsApi.create({ title: trimmedTitle, content: trimmedContent });
      router.replace('/my-posts');
    } catch (err) {
      setError(getErrorMessage(err, '发布失败，请稍后再试'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="关闭发帖页面"
            style={styles.closeButton}
          >
            <MaterialCommunityIcons name="close" size={24} color={COLORS.text} />
          </Pressable>
          <Text style={styles.topTitle}>发帖子</Text>
          <Button
            compact
            mode="contained"
            loading={submitting}
            disabled={submitting || !title.trim() || !content.trim()}
            onPress={() => {
              void handlePublish();
            }}
            style={styles.publishButton}
          >
            发布
          </Button>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
          keyboardShouldPersistTaps="handled"
        >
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
            placeholder="发表求书推书、剧情角色讨论，也可以写下你的读书笔记……"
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
            style={styles.publishBottom}
          >
            发布帖子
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
  },
  topTitle: {
    flex: 1,
    marginLeft: 4,
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  publishButton: {
    borderRadius: 10,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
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
  publishBottom: {
    marginTop: 18,
    borderRadius: 12,
  },
});
