import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usersApi } from '@/api/users';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';
import { getErrorMessage } from '@/utils/error';

export default function ChangePasswordScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!currentPassword) {
      setError('请输入当前密码');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 72) {
      setError('新密码长度需在 8-72 位之间');
      return;
    }
    if (newPassword === currentPassword) {
      setError('新密码不能与当前密码相同');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await usersApi.changePassword({ currentPassword, newPassword });
      router.back();
    } catch (err) {
      setError(getErrorMessage(err, '修改密码失败，请稍后再试'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '修改密码',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <View style={[styles.screen, { paddingBottom: insets.bottom + 24 }]}>
        <Text variant="bodySmall" style={styles.hint}>
          请输入当前密码，并设置一个新的登录密码。新密码长度为 8-72 位。
        </Text>
        <TextInput
          label="当前密码"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          mode="outlined"
          style={styles.input}
          disabled={saving}
        />
        <TextInput
          label="新密码"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          mode="outlined"
          style={styles.input}
          disabled={saving}
        />
        <TextInput
          label="确认新密码"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          mode="outlined"
          style={styles.input}
          disabled={saving}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          mode="contained"
          loading={saving}
          disabled={saving}
          onPress={() => {
            void handleSubmit();
          }}
          style={styles.submit}
        >
          保存新密码
        </Button>
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  hint: {
    marginBottom: 16,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  input: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
  },
  error: {
    marginBottom: 12,
    color: COLORS.danger,
  },
  submit: {
    marginTop: 6,
    borderRadius: 12,
  },
});
