import React, { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { ActivityIndicator, Button, Card, Text } from 'react-native-paper';
import { WebView } from 'react-native-webview';

import { API_BASE_URL } from '@/api/http';
import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

const GAME_URL = `${API_BASE_URL}/game/index.html`;
const GAME_STATUS_URL = `${API_BASE_URL}/api/game/status`;

type GameStatus = 'checking' | 'ready' | 'missing';

export default function GameScreen() {
  const styles = useThemedStyles(baseStyles);
  const [status, setStatus] = useState<GameStatus>('checking');
  const [reloadKey, setReloadKey] = useState(0);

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

  const isReady = status === 'ready';

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '游戏',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
          headerRight: () =>
            isReady ? (
              <Button
                compact
                mode="text"
                textColor="#ffffff"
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
          <Text style={styles.loadingText}>正在打开游戏……</Text>
        </View>
      ) : status === 'missing' ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="gamepad-variant-outline" size={54} color={COLORS.primary} />
          <Text variant="titleLarge" style={styles.title}>
            书页奇旅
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
      ) : Platform.OS === 'web' ? (
        <View style={styles.gameContainer}>
          {React.createElement('iframe', {
            key: reloadKey,
            title: '书页奇旅',
            src: GAME_URL,
            allow: 'autoplay; fullscreen',
            style: { width: '100%', height: '100%', border: 'none' },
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
    backgroundColor: COLORS.background,
  },
});
