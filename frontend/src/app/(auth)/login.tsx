import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { AuthScreen } from '@/components/AuthScreen';
import { getErrorMessage } from '@/utils/error';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!username.trim()) {
      setError('请输入用户名');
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
      router.replace('/tasks');
    } catch (err) {
      setError(getErrorMessage(err, '登录失败，请检查网络'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthScreen title="TaskHub" subtitle="登录后管理你的任务">
      <TextInput
        label="用户名"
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

const styles = StyleSheet.create({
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
