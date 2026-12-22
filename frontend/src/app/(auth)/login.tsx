import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { AuthScreen } from '@/components/AuthScreen';
import { useThemedStyles } from '@/themedStyles';
import { getErrorMessage } from '@/utils/error';

export default function LoginScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!username.trim()) {
      setError('请输入账号');
      return;
    }
    if (!password) {
      setError('请输入密码');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login({ username: username.trim(), password });
      router.replace('/');
    } catch (err) {
      setError(getErrorMessage(err, '登录失败，请检查网络'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthScreen title="BookHub" subtitle="登录后开始阅读">
      <TextInput
        label="账号"
        value={username}
        onChangeText={setUsername}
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
        onSubmitEditing={() => {
          void handleLogin();
        }}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        mode="contained"
        onPress={() => {
          void handleLogin();
        }}
        loading={submitting}
        disabled={submitting}
        style={styles.submitButton}
      >
        登录
      </Button>
      <Button
        mode="text"
        onPress={() => router.push('/register')}
        disabled={submitting}
      >
        没有账号？去注册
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
