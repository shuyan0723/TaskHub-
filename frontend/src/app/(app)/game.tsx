import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Image,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useFocusEffect } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { WebView } from 'react-native-webview';

import { API_BASE_URL } from '@/api/http';
import { useThemedStyles } from '@/themedStyles';

// Web 端使用同源静态资源，原生端用 WebView 加载后端 /game。
const GAME_CONTENT_BASE = Platform.OS === 'web' ? '/game' : `${API_BASE_URL}/game`;
const GAME_STATUS_URL = `${API_BASE_URL}/api/game/status`;
const SERIF_FONT =
  Platform.select({
    ios: 'Songti SC',
    android: 'serif',
    web: '"Songti SC", "Noto Serif SC", "STSong", serif',
    default: 'serif',
  }) || 'serif';

type GameStatus = 'checking' | 'ready' | 'missing';

type GameEntry = {
  id: string;
  kicker: string;
  title: string;
  genre: string;
  tagline: string;
  cover: string;
  path: string;
  badge: string;
  meta: string;
  status: 'full' | 'demo';
};

const GAME_CATALOG: GameEntry[] = [
  {
    id: 'jinye',
    kicker: '卷一 · 已启封',
    title: '烬夜西苑',
    genre: '明 · 宫墙悬疑',
    tagline: '一具没有烟灰的焦尸，一场所有人都在等的火。',
    cover: '/assets/art/cg-dawn.jpg',
    path: '/index.html',
    badge: '完整版',
    meta: '4 结局',
    status: 'full',
  },
  {
    id: 'linan',
    kicker: '卷二 · 已启封',
    title: '临安夜审',
    genre: '南宋 · 推官断案',
    tagline: '半张盐引，一具尸首，整座临安府的账。',
    cover: '/assets/games/linan-cover.jpg',
    path: '/demos/linan/index.html',
    badge: '完整版',
    meta: '5 章 · 4 结局',
    status: 'full',
  },
  {
    id: 'changye',
    kicker: '卷三 · 已启封',
    title: '长夜客栈',
    genre: '武侠 · 暴雪山庄',
    tagline: '大雪封山，七个人，只有六间房。',
    cover: '/assets/games/changye-cover.jpg',
    path: '/demos/changye/index.html',
    badge: '完整版',
    meta: '5 章 · 4 结局',
    status: 'full',
  },
];

const HALL_BACKGROUND = '/assets/art/study.jpg';

function gameUrl(path: string): string {
  return `${GAME_CONTENT_BASE}${path}`;
}

export default function GameScreen() {
  const styles = useThemedStyles(baseStyles);
  const [status, setStatus] = useState<GameStatus>('checking');
  const [reloadKey, setReloadKey] = useState(0);
  const [focused, setFocused] = useState(true);
  const [appSuspended, setAppSuspended] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameEntry | null>(null);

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

  const isActive = focused && !appSuspended;

  // Android 返回键：在游戏里先回书场，不直接离开游戏中心。
  useEffect(() => {
    if (!selectedGame || !isActive || Platform.OS === 'web') {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSelectedGame(null);
      return true;
    });
    return () => subscription.remove();
  }, [isActive, selectedGame]);

  const openGame = (game: GameEntry) => {
    setSelectedGame(game);
  };

  const currentGame = selectedGame;
  const currentUrl = currentGame ? gameUrl(currentGame.path) : '';
  const isReady = status === 'ready';

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: currentGame ? currentGame.title : '游戏中心',
          headerStyle: { backgroundColor: '#080708' },
          headerTintColor: '#d9c9ad',
          headerTitleStyle: { fontWeight: '700' },
          gestureEnabled: !currentGame,
          headerLeft: currentGame
            ? () => (
                <Pressable
                  onPress={() => setSelectedGame(null)}
                  style={({ pressed }) => [styles.headerBack, pressed && styles.headerBackPressed]}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="返回夜话书场"
                >
                  <MaterialCommunityIcons name="chevron-left" size={26} color="#d9c9ad" />
                  <Text style={styles.headerBackText}>书场</Text>
                </Pressable>
              )
            : undefined,
          headerRight: currentGame && isReady
            ? () => (
                <Button
                  compact
                  mode="text"
                  textColor="#d9c9ad"
                  onPress={() => setReloadKey((value) => value + 1)}
                >
                  刷新
                </Button>
              )
            : undefined,
        }}
      />

      {status === 'checking' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c99a58" />
          <Text style={styles.loadingText}>正在点灯……</Text>
        </View>
      ) : status === 'missing' ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="book-open-page-variant-outline" size={54} color="#c99a58" />
          <Text variant="titleLarge" style={styles.title}>
            夜话书场
          </Text>
          <Text style={styles.subtitle}>书场还在布置，稍后再来。</Text>
          <Card style={styles.tipCard} mode="outlined">
            <Card.Content>
              <Text style={styles.tipText}>
                请确认游戏静态产物已放在 src/main/resources/static/game/ 目录，并已同步到 Web 端的
                frontend/public/game/，然后点击「重新检查」。
              </Text>
            </Card.Content>
          </Card>
          <Button
            mode="contained"
            buttonColor="#8d362e"
            textColor="#f8ead6"
            icon="refresh"
            onPress={() => {
              void checkGame();
            }}
            style={styles.retryButton}
          >
            重新检查
          </Button>
        </View>
      ) : currentGame ? (
        !isActive ? (
          <View style={styles.gameContainer} />
        ) : Platform.OS === 'web' ? (
          <View style={styles.gameContainer}>
            {React.createElement('iframe', {
              key: `${currentGame.id}-${reloadKey}`,
              title: currentGame.title,
              src: currentUrl,
              allow: 'autoplay; fullscreen',
              style: { width: '100%', height: '100%', border: 'none', backgroundColor: '#050506' },
            })}
          </View>
        ) : (
          <WebView
            key={`${currentGame.id}-${reloadKey}`}
            source={{ uri: currentUrl }}
            style={styles.gameContainer}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            onError={() => setStatus('missing')}
          />
        )
      ) : (
        <GameHall styles={styles} onOpenGame={openGame} />
      )}
    </>
  );
}

function GameHall({
  styles,
  onOpenGame,
}: {
  styles: ReturnType<typeof useThemedStyles<typeof baseStyles>>;
  onOpenGame: (game: GameEntry) => void;
}) {
  const featured = GAME_CATALOG[0];
  const moreVolumes = GAME_CATALOG.filter((game) => game.id !== featured.id);

  return (
    <ImageBackground
      source={{ uri: gameUrl(HALL_BACKGROUND) }}
      style={styles.hallBackground}
      imageStyle={styles.hallBackgroundImage}
      resizeMode="cover"
    >
      <LinearGradient
        colors={['rgba(4, 3, 5, 0.55)', 'rgba(5, 4, 6, 0.82)', 'rgba(3, 3, 4, 0.98)']}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        style={styles.hallScroll}
        contentContainerStyle={styles.hallContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hallHead}>
          <Text style={styles.hallOverline}>游戏大厅</Text>
          <Text style={styles.hallTitle}>夜话书场</Text>
          <Text style={styles.hallTagline}>灯下翻一卷，进去活一回。</Text>
        </View>

        <Pressable
          onPress={() => onOpenGame(featured)}
          style={({ pressed }) => [styles.featuredCard, pressed && styles.pressedCard]}
          accessibilityRole="button"
          accessibilityLabel={`进入${featured.title}`}
        >
          <Image source={{ uri: gameUrl(featured.cover) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(8, 5, 6, 0.08)', 'rgba(8, 5, 6, 0.34)', 'rgba(8, 5, 6, 0.97)']}
            locations={[0, 0.46, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.featuredContent}>
            <View style={styles.featuredBadgeRow}>
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>{featured.badge}</Text>
              </View>
              <Text style={styles.featuredKicker}>{featured.kicker}</Text>
            </View>
            <Text style={styles.featuredTitle}>{featured.title}</Text>
            <Text style={styles.featuredGenre}>{featured.genre}</Text>
            <Text style={styles.featuredTagline}>{featured.tagline}</Text>
            <View style={styles.featuredFoot}>
              <Text style={styles.featuredMeta}>{featured.meta}</Text>
              <View style={styles.featuredOpen}>
                <Text style={styles.featuredOpenText}>入卷</Text>
                <MaterialCommunityIcons name="arrow-right" size={18} color="#f0cc94" />
              </View>
            </View>
          </View>
        </Pressable>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>新卷 · 已启封</Text>
          <Text style={styles.sectionNote}>两卷 · 完整版</Text>
        </View>

        <View style={styles.demoRow}>
          {moreVolumes.map((game) => (
            <Pressable
              key={game.id}
              onPress={() => onOpenGame(game)}
              style={({ pressed }) => [styles.demoCard, pressed && styles.pressedCard]}
              accessibilityRole="button"
              accessibilityLabel={`打开${game.title}`}
            >
              <View style={styles.demoCoverWrap}>
                <Image source={{ uri: gameUrl(game.cover) }} style={styles.demoCover} resizeMode="cover" />
                <LinearGradient
                  colors={['rgba(5, 5, 7, 0)', 'rgba(5, 5, 7, 0.66)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.demoBadge}>
                  <Text style={styles.demoBadgeText}>{game.badge}</Text>
                </View>
                <View style={styles.demoCoverMeta}>
                  <Text style={styles.demoCoverKicker}>{game.kicker}</Text>
                </View>
              </View>
              <Text style={styles.demoTitle}>{game.title}</Text>
              <Text style={styles.demoGenre}>{game.genre}</Text>
              <Text style={styles.demoTagline} numberOfLines={2}>
                {game.tagline}
              </Text>
              <View style={styles.demoFooter}>
                <Text style={styles.demoMeta}>{game.meta}</Text>
                <MaterialCommunityIcons name="arrow-right" size={16} color="#d4ad76" />
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.futureCard}>
          <MaterialCommunityIcons name="feather" size={22} color="#927c62" />
          <View style={styles.futureTextWrap}>
            <Text style={styles.futureTitle}>下一卷，还在灯下写。</Text>
            <Text style={styles.futureBody}>旧故事会陆续启封；先挑一卷，推门进去。</Text>
          </View>
        </View>

        <Text style={styles.hallFooter}>夜话书场 · 每卷都是一场可以选的路</Text>
      </ScrollView>
    </ImageBackground>
  );
}

const baseStyles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: '#060506',
  },
  loadingText: {
    marginTop: 14,
    color: '#b9a58c',
    letterSpacing: 2,
  },
  title: {
    marginTop: 14,
    color: '#f2e5d0',
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 6,
    color: '#b09d85',
  },
  tipCard: {
    marginTop: 22,
    backgroundColor: '#100c0d',
    borderColor: 'rgba(214,177,111,0.25)',
    borderRadius: 14,
  },
  tipText: {
    color: '#b8a58c',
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
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 2,
    paddingRight: 8,
    paddingVertical: 4,
  },
  headerBackPressed: {
    opacity: 0.6,
  },
  headerBackText: {
    marginLeft: -3,
    color: '#d9c9ad',
    fontSize: 14,
    letterSpacing: 1,
  },
  hallBackground: {
    flex: 1,
    backgroundColor: '#050405',
  },
  hallBackgroundImage: {
    opacity: 0.82,
  },
  hallScroll: {
    flex: 1,
  },
  hallContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 38,
  },
  hallHead: {
    marginBottom: 18,
  },
  hallOverline: {
    color: '#c59b5e',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 4,
  },
  hallTitle: {
    marginTop: 2,
    color: '#f4ead8',
    fontFamily: SERIF_FONT,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: 5,
  },
  hallTagline: {
    marginTop: 6,
    color: '#c6b49b',
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: 1,
  },
  featuredCard: {
    height: 342,
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(214,177,111,0.28)',
    backgroundColor: '#140d0d',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  pressedCard: {
    opacity: 0.92,
  },
  featuredContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 18,
    paddingTop: 24,
  },
  featuredBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  featuredBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    backgroundColor: 'rgba(160, 47, 39, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,226,188,0.25)',
  },
  featuredBadgeText: {
    color: '#f9e6cd',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  featuredKicker: {
    color: '#d5ae74',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  featuredTitle: {
    color: '#fff1dd',
    fontFamily: SERIF_FONT,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 3,
    lineHeight: 44,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  featuredGenre: {
    marginTop: 2,
    color: '#deb884',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  featuredTagline: {
    marginTop: 8,
    maxWidth: 310,
    color: '#e2d4be',
    fontSize: 13,
    lineHeight: 20,
  },
  featuredFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  featuredMeta: {
    color: '#a89174',
    fontSize: 11,
    letterSpacing: 1,
  },
  featuredOpen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredOpenText: {
    color: '#f0cc94',
    fontSize: 13,
    letterSpacing: 2,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#ead9bf',
    fontFamily: SERIF_FONT,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 2,
  },
  sectionNote: {
    color: '#8e7f6d',
    fontSize: 11,
    letterSpacing: 1,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  demoCard: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(214,177,111,0.2)',
    backgroundColor: 'rgba(8, 9, 11, 0.76)',
    paddingBottom: 12,
  },
  demoCoverWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 0.75,
    backgroundColor: '#141416',
    overflow: 'hidden',
  },
  demoCover: {
    width: '100%',
    height: '100%',
  },
  demoBadge: {
    position: 'absolute',
    top: 9,
    left: 9,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,224,180,0.32)',
    backgroundColor: 'rgba(24, 14, 13, 0.78)',
  },
  demoBadgeText: {
    color: '#f3d09c',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  demoCoverMeta: {
    position: 'absolute',
    right: 10,
    bottom: 9,
    left: 10,
  },
  demoCoverKicker: {
    color: '#e8c18d',
    fontSize: 10,
    letterSpacing: 1.2,
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  demoTitle: {
    marginTop: 10,
    paddingHorizontal: 10,
    color: '#f2e6d3',
    fontFamily: SERIF_FONT,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  demoGenre: {
    marginTop: 2,
    paddingHorizontal: 10,
    color: '#b9a68d',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  demoTagline: {
    minHeight: 32,
    marginTop: 6,
    paddingHorizontal: 10,
    color: '#8f8170',
    fontSize: 11,
    lineHeight: 16,
  },
  demoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingHorizontal: 10,
  },
  demoMeta: {
    color: '#a89174',
    fontSize: 10,
    letterSpacing: 1,
  },
  futureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
    padding: 15,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(214,177,111,0.25)',
    borderRadius: 12,
    backgroundColor: 'rgba(8, 8, 10, 0.4)',
  },
  futureTextWrap: {
    flex: 1,
  },
  futureTitle: {
    color: '#bba88e',
    fontSize: 13,
    letterSpacing: 1,
  },
  futureBody: {
    marginTop: 4,
    color: '#837665',
    fontSize: 11,
    lineHeight: 17,
  },
  hallFooter: {
    marginTop: 20,
    color: '#71665a',
    fontSize: 10,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
