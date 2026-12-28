import React from 'react';
import type { ComponentProps } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PERSON_QUIZZES } from '@/constants/personQuiz';
import { getQuizTheme, HUB_THEME } from '@/constants/classicThemes';
import { useThemedStyles } from '@/themedStyles';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const CLEAR_FONT = Platform.select({
  web: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", "Helvetica Neue", Arial, sans-serif',
  ios: 'PingFang SC',
  android: 'sans-serif',
  default: 'sans-serif',
});

export default function MiniProgramsScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hubTheme = HUB_THEME;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '趣味测试',
          headerStyle: { backgroundColor: hubTheme.paper },
          headerTintColor: hubTheme.ink,
          headerTitleStyle: { fontFamily: CLEAR_FONT, fontWeight: '700' },
          headerShadowVisible: false,
        }}
      />
      <View style={[styles.screen, { backgroundColor: hubTheme.paper }]}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 32 },
          ]}
        >
          <Text style={[styles.intro, { color: hubTheme.ink }]}>BookHub 趣味测试中心</Text>
          <Text style={[styles.introHint, { color: hubTheme.inkSoft }]}>
            用几张轻松的小卡片，找到下一本适合你的书，也测测你的性格
          </Text>

          <Card
            style={[
              styles.featureCard,
              { backgroundColor: hubTheme.card, borderColor: hubTheme.border },
            ]}
            mode="outlined"
          >
            <Card.Content style={styles.featureContent}>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: hubTheme.iconBg, borderColor: hubTheme.gold },
                ]}
              >
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={34}
                  color={hubTheme.accent}
                />
              </View>
              <Text
                variant="titleLarge"
                style={[styles.featureTitle, { color: hubTheme.ink }]}
              >
                测测你适合读什么书
              </Text>
              <Text style={[styles.featureDesc, { color: hubTheme.inkSoft }]}>
                5 张卡片，每张 3 个选项。从一页书开始，找到此刻最适合你的书。
              </Text>
              <View style={styles.tagRow}>
                {['5 张卡片', '3 选 1', '专属书单'].map((label) => (
                  <Text
                    key={label}
                    style={[
                      styles.tag,
                      {
                        borderColor: hubTheme.tagBorder,
                        backgroundColor: hubTheme.tagBg,
                        color: hubTheme.accentDeep,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                ))}
              </View>
              <Button
                mode="contained"
                icon="play"
                onPress={() => router.push('/book-test')}
                style={styles.startButton}
                contentStyle={styles.startButtonContent}
                buttonColor={hubTheme.accent}
                textColor={hubTheme.card}
                labelStyle={styles.buttonLabel}
              >
                开始测试
              </Button>
            </Card.Content>
          </Card>

          <Text style={[styles.sectionTitle, { color: hubTheme.ink }]}>更多性格测试</Text>
          {PERSON_QUIZZES.map((quiz) => {
            const quizTheme = getQuizTheme(quiz.id);
            return (
              <Pressable
                key={quiz.id}
                accessibilityRole="button"
                accessibilityLabel={quiz.title}
                onPress={() => router.push(`/ancient-test?quiz=${quiz.id}`)}
                style={({ pressed }) => [styles.quizCardWrap, pressed && styles.pressed]}
              >
                <Card
                  style={[
                    styles.quizCard,
                    { backgroundColor: quizTheme.card, borderColor: quizTheme.border },
                  ]}
                  mode="outlined"
                >
                  <Card.Content style={[styles.quizContent, { borderColor: quizTheme.line }]}>
                    <View
                      style={[
                        styles.quizIconWrap,
                        { borderColor: quizTheme.gold, backgroundColor: quizTheme.iconBg },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={quiz.icon as IconName}
                        size={24}
                        color={quizTheme.accent}
                      />
                    </View>
                    <View style={styles.quizInfo}>
                      <Text style={[styles.quizTitle, { color: quizTheme.ink }]}>
                        {quiz.title}
                      </Text>
                      <Text
                        style={[styles.quizTagline, { color: quizTheme.inkSoft }]}
                        numberOfLines={2}
                      >
                        {quiz.tagline}
                      </Text>
                      <View style={styles.quizTags}>
                        {quiz.tags.map((tag) => (
                          <Text
                            key={tag}
                            style={[
                              styles.quizTag,
                              {
                                borderColor: quizTheme.tagBorder,
                                backgroundColor: quizTheme.tagBg,
                                color: quizTheme.accentDeep,
                              },
                            ]}
                          >
                            {tag}
                          </Text>
                        ))}
                      </View>
                    </View>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={20}
                      color={quizTheme.inkSoft}
                    />
                  </Card.Content>
                </Card>
              </Pressable>
            );
          })}
          <Text style={[styles.moreNote, { color: hubTheme.inkSoft }]}>
            更多小测试还在准备中
          </Text>
        </ScrollView>
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: HUB_THEME.paper,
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
    color: HUB_THEME.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0,
    textAlign: 'center',
  },
  introHint: {
    marginTop: 5,
    marginBottom: 18,
    color: HUB_THEME.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    textAlign: 'center',
  },
  featureCard: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 20,
    backgroundColor: HUB_THEME.card,
    borderColor: HUB_THEME.border,
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    elevation: 0,
    shadowColor: 'transparent',
  },
  featureContent: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: HUB_THEME.line,
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: HUB_THEME.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: HUB_THEME.iconBg,
  },
  featureTitle: {
    marginTop: 16,
    color: HUB_THEME.ink,
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
    letterSpacing: 0,
    textAlign: 'center',
  },
  featureDesc: {
    marginTop: 8,
    color: HUB_THEME.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 14,
    lineHeight: 22,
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
    borderColor: HUB_THEME.tagBorder,
    backgroundColor: HUB_THEME.tagBg,
    color: HUB_THEME.accentDeep,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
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
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  sectionTitle: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 10,
    marginTop: 4,
    color: HUB_THEME.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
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
    backgroundColor: HUB_THEME.card,
    borderColor: HUB_THEME.border,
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
    borderColor: HUB_THEME.line,
    borderRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  quizIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: HUB_THEME.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: HUB_THEME.iconBg,
  },
  quizInfo: {
    flex: 1,
  },
  quizTitle: {
    color: HUB_THEME.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
  },
  quizTagline: {
    marginTop: 4,
    color: HUB_THEME.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    lineHeight: 18,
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
    borderColor: HUB_THEME.tagBorder,
    backgroundColor: HUB_THEME.tagBg,
    color: HUB_THEME.accentDeep,
    fontFamily: CLEAR_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  moreNote: {
    marginTop: 4,
    color: HUB_THEME.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    textAlign: 'center',
  },
});
