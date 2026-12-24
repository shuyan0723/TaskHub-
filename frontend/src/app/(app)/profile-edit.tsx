import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { Avatar, Button, Card, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import { usersApi } from '@/api/users';
import { useAuth } from '@/auth/AuthContext';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

const AVATAR_PROMPT_EXAMPLE =
  '一位坐在窗边看书的短发女孩，身边堆着书和绿植，暖黄色台灯，治愈系扁平插画，圆形头像构图';

export default function ProfileEditScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, refreshUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [savingError, setSavingError] = useState<string | null>(null);
  const [avatarMenuVisible, setAvatarMenuVisible] = useState(false);
  const [generatingAvatar, setGeneratingAvatar] = useState(false);
  const [confirmingAvatar, setConfirmingAvatar] = useState(false);
  const [avatarStep, setAvatarStep] = useState<'options' | 'ai'>('options');
  const [avatarPrompt, setAvatarPrompt] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<{
    previewId: string;
    previewUrl: string;
  } | null>(null);

  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();
  const avatarUri = resolveAssetUrl(user?.avatarUrl);

  async function handleChooseAvatar() {
    setUploading(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showMessage('需要相册权限', '请在系统设置中允许 BookHub 访问相册');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const form = new FormData();
      const fallbackName = `avatar-${Date.now()}.jpg`;
      if (Platform.OS === 'web') {
        if (asset.file) {
          form.append('file', asset.file, asset.fileName ?? fallbackName);
        } else {
          const response = await fetch(asset.uri);
          const blob = await response.blob();
          form.append('file', blob, asset.fileName ?? fallbackName);
        }
      } else {
        const contentType = asset.mimeType ?? 'image/jpeg';
        const extension = contentType.includes('png') ? 'png' : 'jpg';
        form.append(
          'file',
          {
            uri: asset.uri,
            name: asset.fileName ?? `avatar-${Date.now()}.${extension}`,
            type: contentType,
          } as unknown as Blob,
        );
      }

      await usersApi.uploadAvatar(form);
      await refreshUser();
    } catch (err) {
      showMessage('头像上传失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setSavingError(null);
    try {
      await usersApi.updateProfile({
        nickname: nickname.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshUser();
      router.back();
    } catch (err) {
      setSavingError(getErrorMessage(err, '保存失败，请稍后重试'));
    } finally {
      setSaving(false);
    }
  }

  function closeAvatarMenu() {
    if (generatingAvatar || confirmingAvatar) {
      return;
    }
    setAvatarMenuVisible(false);
    setAvatarStep('options');
    setAvatarPrompt('');
    setAvatarPreview(null);
  }

  function openAvatarMenu() {
    setAvatarStep('options');
    setAvatarPreview(null);
    setAvatarMenuVisible(true);
  }

  async function handleGenerateAvatar() {
    if (generatingAvatar || confirmingAvatar) {
      return;
    }
    setGeneratingAvatar(true);
    try {
      const preview = await usersApi.generateAvatar(avatarPrompt);
      setAvatarPreview(preview);
    } catch (err) {
      showMessage('AI 头像生成失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setGeneratingAvatar(false);
    }
  }

  async function handleConfirmAvatar() {
    if (!avatarPreview || generatingAvatar || confirmingAvatar) {
      return;
    }
    setConfirmingAvatar(true);
    try {
      await usersApi.confirmAvatar(avatarPreview.previewId);
      await refreshUser();
      setAvatarMenuVisible(false);
      setAvatarStep('options');
      setAvatarPrompt('');
      setAvatarPreview(null);
      showMessage('头像已替换', '新的头像已保存');
    } catch (err) {
      showMessage('替换头像失败', getErrorMessage(err, '请稍后重试'));
    } finally {
      setConfirmingAvatar(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '编辑资料',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card} mode="outlined">
          <Card.Content style={styles.avatarSection}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" transition={200} />
            ) : (
              <Avatar.Text
                size={96}
                label={initial}
                style={styles.avatar}
                labelStyle={styles.avatarLabel}
              />
            )}
            <Text variant="bodySmall" style={styles.avatarHint}>
              设置一个头像，让书架更有你的样子
            </Text>
            <Button
              mode="outlined"
              icon="camera-outline"
              onPress={openAvatarMenu}
              loading={uploading}
              disabled={uploading || saving || generatingAvatar}
            >
              更换头像
            </Button>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="outlined">
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              个人信息
            </Text>
            <TextInput
              label="昵称"
              value={nickname}
              onChangeText={setNickname}
              mode="outlined"
              maxLength={50}
              style={styles.input}
              disabled={saving}
            />
            <TextInput
              label="简介"
              value={bio}
              onChangeText={setBio}
              mode="outlined"
              multiline
              numberOfLines={4}
              maxLength={500}
              style={[styles.input, styles.bioInput]}
              disabled={saving}
            />
            {savingError ? <Text style={styles.error}>{savingError}</Text> : null}
            <Button
              mode="contained"
              onPress={() => {
                void handleSave();
              }}
              loading={saving}
              disabled={saving || uploading}
              style={styles.saveButton}
            >
              保存资料
            </Button>
          </Card.Content>
        </Card>

        <Pressable
          onPress={() => router.push('/account')}
          accessibilityRole="button"
          accessibilityLabel="切换账号"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <Card style={styles.card} mode="outlined">
            <Card.Content style={styles.switchRow}>
              <View style={styles.switchIcon}>
                <MaterialCommunityIcons name="account-switch-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.switchText}>
                <Text style={styles.switchTitle}>切换账号</Text>
                <Text style={styles.switchHint}>修改密码、退出登录</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
            </Card.Content>
          </Card>
        </Pressable>
      </ScrollView>

      <Modal
        visible={avatarMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={closeAvatarMenu}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeAvatarMenu}
            accessibilityLabel="关闭更换头像选项"
          />
          <Card style={styles.avatarMenuCard} mode="elevated">
            <Card.Content>
              {avatarStep === 'options' ? (
                <>
                  <View style={styles.avatarMenuHeader}>
                    <View style={styles.avatarMenuHeaderText}>
                      <Text variant="titleLarge" style={styles.avatarMenuTitle}>
                        更换头像
                      </Text>
                      <Text style={styles.avatarMenuHint}>
                        上传一张喜欢的照片，或让 AI 根据你的喜好创作头像
                      </Text>
                    </View>
                    <Pressable
                      onPress={closeAvatarMenu}
                      accessibilityRole="button"
                      accessibilityLabel="关闭更换头像选项"
                      disabled={generatingAvatar}
                      style={styles.avatarMenuClose}
                    >
                      <MaterialCommunityIcons name="close" size={22} color={COLORS.textMuted} />
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={() => {
                      setAvatarMenuVisible(false);
                      void handleChooseAvatar();
                    }}
                    disabled={uploading || generatingAvatar}
                    accessibilityRole="button"
                    accessibilityLabel="上传头像"
                    style={({ pressed }) => [
                      styles.avatarOption,
                      pressed && styles.pressed,
                      (uploading || generatingAvatar) && styles.avatarOptionDisabled,
                    ]}
                  >
                    <View style={styles.avatarOptionIcon}>
                      <MaterialCommunityIcons name="image-outline" size={22} color="#2563eb" />
                    </View>
                    <View style={styles.avatarOptionText}>
                      <Text style={styles.avatarOptionTitle}>上传头像</Text>
                      <Text style={styles.avatarOptionHint}>从相册选择一张照片</Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
                  </Pressable>

                  <View style={styles.avatarOptionDivider} />

                  <Pressable
                    onPress={() => setAvatarStep('ai')}
                    disabled={generatingAvatar}
                    accessibilityRole="button"
                    accessibilityLabel="AI 生成头像"
                    style={({ pressed }) => [
                      styles.avatarOption,
                      pressed && styles.pressed,
                      generatingAvatar && styles.avatarOptionDisabled,
                    ]}
                  >
                    <View style={[styles.avatarOptionIcon, styles.avatarAiIcon]}>
                      <MaterialCommunityIcons name="creation" size={22} color="#7c3aed" />
                    </View>
                    <View style={styles.avatarOptionText}>
                      <Text style={styles.avatarOptionTitle}>AI 生成头像</Text>
                      <Text style={styles.avatarOptionHint}>
                        输入提示词，或根据你书架上喜欢的书自动创作
                      </Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
                  </Pressable>
                </>
              ) : (
                <>
                  <View style={styles.avatarMenuHeader}>
                    <View style={styles.avatarMenuHeaderText}>
                      <Text variant="titleLarge" style={styles.avatarMenuTitle}>
                        AI 生成头像
                      </Text>
                      <Text style={styles.avatarMenuHint}>
                        {avatarPreview
                          ? '看看这个效果，可以替换头像，也可以重新生成'
                          : '描述你想要的头像画面，留空则根据你的书架喜好自动创作'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={closeAvatarMenu}
                      accessibilityRole="button"
                      accessibilityLabel="关闭更换头像选项"
                      disabled={generatingAvatar || confirmingAvatar}
                      style={styles.avatarMenuClose}
                    >
                      <MaterialCommunityIcons name="close" size={22} color={COLORS.textMuted} />
                    </Pressable>
                  </View>

                  {avatarPreview ? (
                    <>
                      <View style={styles.previewSection}>
                        <View style={styles.previewAvatarWrap}>
                          <Image
                            source={{ uri: resolveAssetUrl(avatarPreview.previewUrl) }}
                            style={styles.previewAvatarImage}
                            contentFit="cover"
                            transition={200}
                          />
                          {generatingAvatar ? (
                            <View style={styles.previewLoadingOverlay}>
                              <ActivityIndicator size="large" color="#ffffff" />
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.previewTitle}>AI 为你生成的头像</Text>
                        <Text style={styles.previewHint}>
                          {generatingAvatar
                            ? '正在重新生成，请稍候…'
                            : '喜欢的话就替换当前头像，不满意可以重新生成'}
                        </Text>
                      </View>

                      <Button
                        mode="text"
                        icon="pencil-outline"
                        onPress={() => setAvatarPreview(null)}
                        disabled={generatingAvatar || confirmingAvatar}
                        style={styles.previewEditButton}
                      >
                        修改提示词
                      </Button>

                      <View style={styles.previewActions}>
                        <Button
                          mode="outlined"
                          onPress={() => {
                            void handleGenerateAvatar();
                          }}
                          loading={generatingAvatar}
                          disabled={generatingAvatar || confirmingAvatar}
                          style={styles.previewActionButton}
                        >
                          重新生成
                        </Button>
                        <Button
                          mode="contained"
                          onPress={() => {
                            void handleConfirmAvatar();
                          }}
                          loading={confirmingAvatar}
                          disabled={generatingAvatar || confirmingAvatar}
                          style={styles.previewActionButton}
                        >
                          替换头像
                        </Button>
                      </View>
                    </>
                  ) : (
                    <>
                      <TextInput
                        label="头像提示词"
                        value={avatarPrompt}
                        onChangeText={setAvatarPrompt}
                        mode="outlined"
                        multiline
                        numberOfLines={3}
                        maxLength={200}
                        placeholder="例如：窗边看书的女孩，暖黄台灯，扁平插画"
                        style={styles.promptInput}
                        disabled={generatingAvatar || confirmingAvatar}
                      />
                      <Text style={styles.promptCount}>{avatarPrompt.length}/200</Text>

                      <View style={styles.promptExample}>
                        <View style={styles.promptExampleHeader}>
                          <Text style={styles.promptExampleLabel}>示例 prompt</Text>
                          <Pressable
                            onPress={() => setAvatarPrompt(AVATAR_PROMPT_EXAMPLE)}
                            disabled={generatingAvatar || confirmingAvatar}
                            accessibilityRole="button"
                            accessibilityLabel="填入示例提示词"
                            style={({ pressed }) => [
                              styles.promptExampleFillButton,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text style={styles.promptExampleFill}>填入示例</Text>
                          </Pressable>
                        </View>
                        <Text style={styles.promptExampleText}>{AVATAR_PROMPT_EXAMPLE}</Text>
                      </View>

                      {generatingAvatar ? (
                        <View style={styles.avatarGenerating}>
                          <ActivityIndicator size="small" color={COLORS.primary} />
                          <Text style={styles.avatarGeneratingText}>
                            {avatarPrompt.trim()
                              ? '正在根据你的提示词创作头像，请稍候…'
                              : '正在根据你的阅读喜好创作头像，请稍候…'}
                          </Text>
                        </View>
                      ) : null}

                      <View style={styles.promptActions}>
                        <Button
                          mode="text"
                          onPress={() => setAvatarStep('options')}
                          disabled={generatingAvatar || confirmingAvatar}
                        >
                          返回
                        </Button>
                        <Button
                          mode="contained"
                          onPress={() => {
                            void handleGenerateAvatar();
                          }}
                          loading={generatingAvatar}
                          disabled={generatingAvatar || confirmingAvatar}
                        >
                          生成头像
                        </Button>
                      </View>
                    </>
                  )}
                </>
              )}
            </Card.Content>
          </Card>
        </View>
      </Modal>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  card: {
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#dbeafe',
  },
  avatar: {
    backgroundColor: '#dbeafe',
  },
  avatarLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  avatarHint: {
    marginTop: 12,
    marginBottom: 14,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  input: {
    marginTop: 12,
    backgroundColor: '#ffffff',
  },
  bioInput: {
    minHeight: 110,
  },
  error: {
    marginTop: 10,
    color: COLORS.danger,
  },
  saveButton: {
    marginTop: 18,
  },
  pressed: {
    opacity: 0.85,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  avatarMenuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
  },
  avatarMenuHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  avatarMenuHeaderText: {
    flex: 1,
    paddingRight: 8,
  },
  avatarMenuTitle: {
    fontWeight: '700',
    color: COLORS.text,
  },
  avatarMenuHint: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  avatarMenuClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatarOptionDisabled: {
    opacity: 0.6,
  },
  avatarOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 12,
  },
  avatarAiIcon: {
    backgroundColor: '#f5f3ff',
  },
  avatarOptionText: {
    flex: 1,
  },
  avatarOptionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  avatarOptionHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  avatarOptionDivider: {
    height: 1,
    marginLeft: 52,
    backgroundColor: COLORS.border,
  },
  avatarGenerating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  avatarGeneratingText: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  promptInput: {
    marginTop: 4,
    backgroundColor: '#ffffff',
  },
  promptCount: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'right',
  },
  promptExample: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
  },
  promptExampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  promptExampleLabel: {
    color: '#6d28d9',
    fontSize: 12,
    fontWeight: '700',
  },
  promptExampleFillButton: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#ede9fe',
  },
  promptExampleFill: {
    color: '#6d28d9',
    fontSize: 11,
    fontWeight: '600',
  },
  promptExampleText: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 18,
  },
  promptActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 16,
  },
  previewSection: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 4,
  },
  previewAvatarWrap: {
    width: 132,
    height: 132,
    borderRadius: 66,
    overflow: 'hidden',
    backgroundColor: '#dbeafe',
  },
  previewAvatarImage: {
    width: '100%',
    height: '100%',
  },
  previewLoadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  previewTitle: {
    marginTop: 12,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  previewHint: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  previewEditButton: {
    alignSelf: 'center',
    marginTop: 2,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  previewActionButton: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 12,
  },
  switchText: {
    flex: 1,
  },
  switchTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  switchHint: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
});
