import React from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemedStyles } from '@/themedStyles';

const SERIF_FONT = Platform.select({
  web: '"Songti SC", "STSong", "Noto Serif SC", "SimSun", serif',
  ios: 'Songti SC',
  android: 'serif',
  default: 'serif',
});

const CLASSIC = {
  paper: '#efe3c8',
  card: '#fbf5e5',
  ink: '#2f2418',
  inkSoft: '#7a6650',
  cinnabar: '#8f3a2d',
  cinnabarDeep: '#733024',
  gold: '#b08a4a',
  line: '#c9b58f',
} as const;

export default function MiniProgramsScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '小程序',
          headerStyle: { backgroundColor: CLASSIC.paper },
          headerTintColor: CLASSIC.ink,
          headerTitleStyle: { fontFamily: SERIF_FONT, fontWeight: '700' },
          headerShadowVisible: false,
        }}
      />
      <View style={styles.screen}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 32 },
          ]}
        >
          <Text style={styles.intro}>BookHub 小程序中心</Text>
          <Text style={styles.introHint}>用一个轻松的小测试，找到下一本适合你的书</Text>

          <Card style={styles.featureCard} mode="outlined">
            <Card.Content style={styles.featureContent}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={34}
                  color={CLASSIC.cinnabar}
                />
              </View>
              <Text variant="titleLarge" style={styles.featureTitle}>
                测测你适合读什么书
              </Text>
              <Text style={styles.featureDesc}>
                5 张卡片，每张 3 个选项。从一页书开始，找到此刻最适合你的书。
              </Text>
              <View style={styles.tagRow}>
                <Text style={styles.tag}>5 张卡片</Text>
                <Text style={styles.tag}>3 选 1</Text>
                <Text style={styles.tag}>专属书单</Text>
              </View>
              <Button
                mode="contained"
                icon="play"
                onPress={() => router.push('/book-test')}
                style={styles.startButton}
                contentStyle={styles.startButtonContent}
                buttonColor={CLASSIC.cinnabar}
                textColor={CLASSIC.card}
                labelStyle={styles.buttonLabel}
              >
                开始测试
              </Button>
            </Card.Content>
          </Card>

          <Text style={styles.sectionTitle}>更多小程序</Text>
          <Card style={styles.moreCard} mode="outlined">
            <Card.Content style={styles.moreContent}>
              <MaterialCommunityIcons
                name="widgets-outline"
                size={24}
                color={CLASSIC.inkSoft}
              />
              <Text style={styles.moreText}>更多阅读小工具正在准备中</Text>
            </Card.Content>
          </Card>
        </ScrollView>
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLASSIC.paper,
  },
  scroll: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 20,
  },
  intro: {
    color: CLASSIC.ink,
    fontFamily: SERIF_FONT,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },
  introHint: {
    marginTop: 5,
    marginBottom: 18,
    color: CLASSIC.inkSoft,
    fontFamily: SERIF_FONT,
    fontSize: 12,
    textAlign: 'center',
  },
  featureCard: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 20,
    backgroundColor: CLASSIC.card,
    borderColor: '#8f6f45',
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    elevation: 0,
    shadowColor: 'transparent',
  },
  featureContent: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: CLASSIC.line,
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: CLASSIC.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fdf8ec',
  },
  featureTitle: {
    marginTop: 16,
    color: CLASSIC.ink,
    fontFamily: SERIF_FONT,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },
  featureDesc: {
    marginTop: 8,
    color: CLASSIC.inkSoft,
    fontFamily: SERIF_FONT,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#c9a76b',
    backgroundColor: '#f1e4c8',
    color: CLASSIC.cinnabarDeep,
    fontFamily: SERIF_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
  startButton: {
    marginTop: 20,
    borderRadius: 6,
    alignSelf: 'stretch',
  },
  startButtonContent: {
    paddingVertical: 6,
  },
  buttonLabel: {
    fontFamily: SERIF_FONT,
    fontWeight: '700',
    letterSpacing: 1,
  },
  sectionTitle: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 10,
    marginTop: 4,
    color: CLASSIC.ink,
    fontFamily: SERIF_FONT,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },
  moreCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: CLASSIC.card,
    borderColor: '#8f6f45',
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    elevation: 0,
    shadowColor: 'transparent',
  },
  moreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: CLASSIC.line,
    borderRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  moreText: {
    color: CLASSIC.inkSoft,
    fontFamily: SERIF_FONT,
    fontSize: 12,
  },
});
