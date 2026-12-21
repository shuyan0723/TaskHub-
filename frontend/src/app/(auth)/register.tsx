import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { AuthScreen } from '@/components/AuthScreen';
import { getErrorMessage } from '@/utils/error';

function validate(
  username: string,
  email: string,
  password: string,
  nickname: string,
): string | null {
  if (!/^[a-zA-Z0-9_]{3,50}$/.test(username)) {
    return '用户名需为 3-50 位字母、数字或下划线';
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return '请输入正确的邮箱';
  }
  if (password.length < 8 || password.length > 72) {
    return '密码长度需在 8-72 位之间';
  }
  if (nickname.length > 50) {
    return '昵称不能超过 50 个字符';
  }
  return null;
}

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister() {
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedNickname = nickname.trim();

    const validationError = validate(trimmedUsername, trimmedEmail, password, trimmedNickname);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await register({
        username: trimmedUsername,
        email: trimmedEmail,
        password,
        nickname: trimmedNickname || undefined,
      });
      router.replace('/tasks');
    } catch (err) {
      setError(getErrorMessage(err, '注册失败，请检查网络'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthScreen title="注册 TaskHub" subtitle="创建账号后即可管理任务">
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
        label="邮箱"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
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
      <TextInput
        label="昵称（可选）"
        value={nickname}
        onChangeText={setNickname}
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
