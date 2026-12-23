import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Button, Card, Text } from 'react-native-paper';
import { WebView } from 'react-native-webview';

import { API_BASE_URL } from '@/api/http';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

// Web 端使用同源静态资源，避开跨域 iframe 在部分 Chrome 下的视口缩放问题；
// 原生端仍由 WebView 加载后端 /game 静态目录。
const GAME_URL = Platform.OS === 'web' ? '/game/index.html' : `${API_BASE_URL}/game/index.html`;
const GAME_STATUS_URL = `${API_BASE_URL}/api/game/status`;

type GameStatus = 'checking' | 'ready' | 'missing';

export default function GameScreen() {
  const styles = useThemedStyles(baseStyles);
  const [status, setStatus] = useState<GameStatus>('checking');
  const [reloadKey, setReloadKey] = useState(0);
  const [focused, setFocused] = useState(true);
  const [appSuspended, setAppSuspended] = useState(false);

  const checkGame = useCallback(async () => {
    setStatus('checking');
    try {
      const response = await fetch(GAME_STATUS_URL, { cache: 'no-store' });
      const payload = (await response.json()) as { data?: { available?: boolean } };
      setStatus(response.ok && payload.data?.available ? 'ready' : 'missing');
    } catch {
      setStatus('missing');
    }
  }, []);

  useEffect(() => {
    void checkGame();
  }, [checkGame]);

  // 离开游戏页面、切到后台时卸载 iframe / WebView，避免音频继续播放。
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') {
        setAppSuspended(true);
      } else if (nextState === 'active') {
        setAppSuspended(false);
      }
    });
    return () => subscription.remove();
  }, []);

  const isReady = status === 'ready';
  const isActive = focused && !appSuspended;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '游戏中心',
          headerStyle: { backgroundColor: '#0a0a0c' },
          headerTintColor: '#d9c9ad',
          headerRight: () =>
            isReady ? (
              <Button
                compact
                mode="text"
                textColor="#d9c9ad"
                onPress={() => setReloadKey((value) => value + 1)}
              >
                刷新
              </Button>
            ) : null,
        }}
      />

      {status === 'checking' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>正在推开那扇门……</Text>
        </View>
      ) : status === 'missing' ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="gamepad-variant-outline" size={54} color={COLORS.primary} />
          <Text variant="titleLarge" style={styles.title}>
            烬夜西苑
          </Text>
          <Text style={styles.subtitle}>剧情游戏正在接入中</Text>
          <Card style={styles.tipCard} mode="outlined">
            <Card.Content>
              <Text style={styles.tipText}>
                请确认游戏的静态产物（包含 index.html）已放在项目的
                src/main/resources/static/game/ 目录，然后点击“重新检查”。
              </Text>
            </Card.Content>
          </Card>
          <Button
            mode="contained"
            icon="refresh"
            onPress={() => {
              void checkGame();
            }}
            style={styles.retryButton}
          >
            重新检查
          </Button>
        </View>
      ) : !isActive ? (
        <View style={styles.gameContainer} />
      ) : Platform.OS === 'web' ? (
        <View style={styles.gameContainer}>
          {React.createElement('iframe', {
            key: reloadKey,
            title: '烬夜西苑',
            src: GAME_URL,
            allow: 'autoplay; fullscreen',
            style: { width: '100%', height: '100%', border: 'none', backgroundColor: '#050506' },
          })}
        </View>
      ) : (
        <WebView
          key={reloadKey}
          source={{ uri: GAME_URL }}
          style={styles.gameContainer}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          onError={() => setStatus('missing')}
        />
      )}
    </>
  );
}

const baseStyles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 14,
    color: COLORS.textMuted,
  },
  title: {
    marginTop: 14,
    color: COLORS.text,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 6,
    color: COLORS.textMuted,
  },
  tipCard: {
    marginTop: 22,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 14,
  },
  tipText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 21,
  },
  retryButton: {
    marginTop: 18,
    borderRadius: 12,
  },
  gameContainer: {
    flex: 1,
    backgroundColor: '#050506',
  },
});
