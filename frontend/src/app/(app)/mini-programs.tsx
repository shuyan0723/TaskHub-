import React from 'react';
import type { ComponentProps } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PERSON_QUIZZES } from '@/constants/personQuiz';
import { useThemedStyles } from '@/themedStyles';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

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
          <Text style={styles.introHint}>用几张轻松的小卡片，找到下一本适合你的书，也测测你的性格</Text>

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

          <Text style={styles.sectionTitle}>更多性格测试</Text>
          {PERSON_QUIZZES.map((quiz) => (
            <Pressable
              key={quiz.id}
              accessibilityRole="button"
              accessibilityLabel={quiz.title}
              onPress={() => router.push(`/ancient-test?quiz=${quiz.id}`)}
              style={({ pressed }) => [styles.quizCardWrap, pressed && styles.pressed]}
            >
              <Card style={styles.quizCard} mode="outlined">
                <Card.Content style={styles.quizContent}>
                  <View style={styles.quizIconWrap}>
                    <MaterialCommunityIcons
                      name={quiz.icon as IconName}
                      size={24}
                      color={quiz.accent ?? CLASSIC.cinnabar}
                    />
                  </View>
                  <View style={styles.quizInfo}>
                    <Text style={styles.quizTitle}>{quiz.title}</Text>
                    <Text style={styles.quizTagline} numberOfLines={2}>{quiz.tagline}</Text>
                    <View style={styles.quizTags}>
                      {quiz.tags.map((tag) => (
                        <Text key={tag} style={styles.quizTag}>{tag}</Text>
                      ))}
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#a08e73" />
                </Card.Content>
              </Card>
            </Pressable>
          ))}
          <Text style={styles.moreNote}>更多小测试还在准备中</Text>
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
  quizCardWrap: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.82,
  },
  quizCard: {
    backgroundColor: CLASSIC.card,
    borderColor: '#8f6f45',
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    elevation: 0,
    shadowColor: 'transparent',
  },
  quizContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: CLASSIC.line,
    borderRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  quizIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: CLASSIC.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fdf8ec',
  },
  quizInfo: {
    flex: 1,
  },
  quizTitle: {
    color: CLASSIC.ink,
    fontFamily: SERIF_FONT,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  quizTagline: {
    marginTop: 4,
    color: CLASSIC.inkSoft,
    fontFamily: SERIF_FONT,
    fontSize: 11,
    lineHeight: 17,
  },
  quizTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  quizTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#c9a76b',
    backgroundColor: '#f1e4c8',
    color: CLASSIC.cinnabarDeep,
    fontFamily: SERIF_FONT,
    fontSize: 9,
    fontWeight: '700',
  },
  moreNote: {
    marginTop: 4,
    color: CLASSIC.inkSoft,
    fontFamily: SERIF_FONT,
    fontSize: 11,
    textAlign: 'center',
  },
});
