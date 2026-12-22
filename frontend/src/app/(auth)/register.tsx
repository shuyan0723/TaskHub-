import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { AuthScreen } from '@/components/AuthScreen';
import { useThemedStyles } from '@/themedStyles';
import { getErrorMessage } from '@/utils/error';

function validate(displayName: string, account: string, password: string): string | null {
  if (!displayName) {
    return '请输入用户名';
  }
  if (displayName.length > 50) {
    return '用户名不能超过 50 个字符';
  }
  if (!/^[A-Za-z0-9_\u4e00-\u9fa5]{2,50}$/.test(account)) {
    return '账号需为 2-50 位文字、数字或下划线';
  }
  if (password.length < 8 || password.length > 72) {
    return '密码长度需在 8-72 位之间';
  }
  return null;
}

export default function RegisterScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { register } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister() {
    const trimmedDisplayName = displayName.trim();
    const trimmedAccount = account.trim();

    const validationError = validate(trimmedDisplayName, trimmedAccount, password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await register({
        username: trimmedAccount,
        nickname: trimmedDisplayName,
        password,
      });
      router.replace('/');
    } catch (err) {
      setError(getErrorMessage(err, '注册失败，请检查网络'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthScreen title="注册 BookHub" subtitle="创建账号后开始阅读">
      <TextInput
        label="用户名"
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="可使用文字、字母和数字"
        mode="outlined"
        style={styles.input}
        disabled={submitting}
      />
      <TextInput
        label="账号"
        value={account}
        onChangeText={setAccount}
        placeholder="用于登录，可自行设置"
        autoCapitalize="none"
        autoCorrect={false}
        mode="outlined"
        style={styles.input}
        disabled={submitting}
      />
      <TextInput
        label="密码"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        mode="outlined"
        style={styles.input}
        disabled={submitting}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        mode="contained"
        onPress={() => {
          void handleRegister();
        }}
        loading={submitting}
        disabled={submitting}
        style={styles.submitButton}
      >
        注册并登录
      </Button>
      <Button
        mode="text"
        onPress={() => router.replace('/login')}
        disabled={submitting}
      >
        已有账号？去登录
      </Button>
    </AuthScreen>
  );
}

const baseStyles = StyleSheet.create({
  input: {
    marginBottom: 14,
    backgroundColor: '#ffffff',
  },
  error: {
    color: '#dc2626',
    marginBottom: 10,
  },
  submitButton: {
    marginTop: 6,
    marginBottom: 6,
  },
});
