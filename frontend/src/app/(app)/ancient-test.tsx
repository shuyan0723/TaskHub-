import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  evaluatePersonQuiz,
  findPersonQuiz,
} from '@/constants/personQuiz';
import { getQuizTheme, type ClassicTheme } from '@/constants/classicThemes';

const CLEAR_FONT = Platform.select({
  web: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", "Helvetica Neue", Arial, sans-serif',
  ios: 'PingFang SC',
  android: 'sans-serif',
  default: 'sans-serif',
});

export default function PersonQuizScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ quiz?: string | string[] }>();
  const rawQuizId = Array.isArray(params.quiz) ? params.quiz[0] : params.quiz;
  const quiz = findPersonQuiz(rawQuizId);
  const theme = useMemo(() => getQuizTheme(quiz.id), [quiz.id]);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const questionCount = quiz.questions.length;
  const totalCards = questionCount + 1;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>(
    () => Array(questionCount).fill(''),
  );

  useEffect(() => {
    setStep(0);
    setAnswers(Array(questionCount).fill(''));
  }, [quiz.id, questionCount]);

  const currentQuestion = step < questionCount ? quiz.questions[step] : null;
  const resultData = useMemo(
    () => (step >= questionCount ? evaluatePersonQuiz(quiz, answers) : null),
    [answers, questionCount, quiz, step],
  );
  const accent = theme.accent;
  const accentDeep = theme.accentDeep;
  const progress = (Math.min(step + 1, totalCards) / totalCards) * 100;

  function selectOption(optionKey: string) {
    setAnswers((prev) => {
      const next = Array.from(
        { length: questionCount },
        (_, index) => prev[index] ?? '',
      );
      next[step] = optionKey;
      for (let index = step + 1; index < questionCount; index += 1) {
        next[index] = '';
      }
      return next;
    });
    setStep((prev) => (prev < questionCount - 1 ? prev + 1 : questionCount));
  }

  function goBack() {
    if (step > 0 && step < questionCount) {
      setStep(step - 1);
    }
  }

  function resetQuiz() {
    setStep(0);
    setAnswers(Array(questionCount).fill(''));
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: quiz.title,
          headerStyle: { backgroundColor: theme.paper },
          headerTintColor: theme.ink,
          headerTitleStyle: { fontFamily: CLEAR_FONT, fontWeight: '700' },
          headerShadowVisible: false,
        }}
      />
      <View style={styles.screen}>
        <View pointerEvents="none" style={styles.watermark}>
          <Text style={[styles.watermarkText, { color: accent, opacity: 0.06 }]}>问</Text>
        </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            {
              justifyContent: step >= questionCount ? 'flex-start' : 'center',
              paddingBottom: insets.bottom + 32,
            },
          ]}
        >
          <View style={styles.progressRow}>
            <Text style={[styles.progressText, { color: accent }]}>
              {step < questionCount ? `第 ${step + 1} / ${totalCards} 张` : '结果卡'}
            </Text>
            <Text style={styles.progressHint}>
              {step < questionCount ? '点击选项进入下一张' : '你的专属结果'}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: accent }]} />
          </View>

          {currentQuestion ? (
            <Card style={styles.card} mode="outlined">
              <Card.Content style={styles.cardContent}>
                <View style={[styles.seal, { backgroundColor: accent }]}>
                  <Text style={styles.sealText}>{currentQuestion.badge}</Text>
                </View>
                <Text variant="titleLarge" style={styles.cardTitle}>
                  {currentQuestion.title}
                </Text>
                {currentQuestion.hint ? (
                  <Text style={styles.cardHint}>{currentQuestion.hint}</Text>
                ) : null}
                <View style={styles.options}>
                  {currentQuestion.options.map((option, index) => {
                    const selected = answers[step] === option.key;
                    return (
                      <Pressable
                        key={option.key}
                        onPress={() => selectOption(option.key)}
                        accessibilityRole="button"
                        accessibilityLabel={option.label}
                        accessibilityState={{ selected }}
                        style={({ pressed }) => [
                          styles.option,
                          selected && [styles.optionSelected, { borderColor: accent }],
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.optionLetter,
                            selected && [
                              styles.optionLetterSelected,
                              { backgroundColor: accent, borderColor: accent },
                            ],
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionLetterText,
                              { color: accent },
                              selected && styles.optionLetterTextSelected,
                            ]}
                          >
                            {String.fromCharCode(65 + index)}
                          </Text>
                        </View>
                        <View style={styles.optionTextWrap}>
                          <Text style={styles.optionLabel}>{option.label}</Text>
                          {option.sublabel ? (
                            <Text style={styles.optionSublabel}>{option.sublabel}</Text>
                          ) : null}
                        </View>
                        <MaterialCommunityIcons
                          name={selected ? 'check-circle' : 'chevron-right'}
                          size={20}
                          color={selected ? accent : theme.inkSoft}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </Card.Content>
            </Card>
          ) : null}

          {step >= questionCount && resultData ? (
            <Card style={styles.card} mode="outlined">
              <Card.Content style={styles.cardContent}>
                <View style={[styles.seal, { backgroundColor: accent }]}>
                  <Text style={styles.sealText}>第 {totalCards} 张 · 结果卡</Text>
                </View>
                <Text variant="titleLarge" style={styles.cardTitle}>
                  {quiz.resultTitle}
                </Text>
                <Text style={[styles.resultName, { color: accent }]}>{resultData.result.name}</Text>
                <Text style={styles.resultTagline}>{resultData.result.tagline}</Text>

                {resultData.keywords.length > 0 ? (
                  <View style={styles.keywordRow}>
                    {resultData.keywords.map((keyword) => (
                      <Text key={keyword} style={[styles.keyword, { color: accentDeep }]}>
                        {keyword}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <Text style={styles.resultHint}>{quiz.resultHint}</Text>
                <Text style={styles.resultDesc}>{resultData.result.description}</Text>

                <View style={styles.traitRow}>
                  {resultData.result.traits.map((trait) => (
                    <Text key={trait} style={[styles.trait, { color: accentDeep }]}>{trait}</Text>
                  ))}
                </View>

                <Text style={styles.resultQuote}>「{resultData.result.quote}」</Text>

                <View style={styles.resultActions}>
                  <Button
                    mode="outlined"
                    onPress={resetQuiz}
                    style={[styles.actionButton, styles.outlinedButton, { borderColor: accent }]}
                    textColor={accentDeep}
                    labelStyle={styles.buttonLabel}
                  >
                    再测一次
                  </Button>
                  <Button
                    mode="contained"
                    onPress={() => router.back()}
                    style={styles.actionButton}
                    buttonColor={accent}
                    textColor={theme.card}
                    labelStyle={styles.buttonLabel}
                  >
                    返回趣味测试
                  </Button>
                </View>
              </Card.Content>
            </Card>
          ) : null}

          {step < questionCount ? (
            <View style={styles.navRow}>
              {step > 0 ? (
                <Button
                  mode="text"
                  icon="chevron-left"
                  onPress={goBack}
                  textColor={accentDeep}
                  labelStyle={styles.buttonLabel}
                >
                  上一张
                </Button>
              ) : (
                <View />
              )}
              <Text style={styles.nextHint}>选好后自动进入下一张</Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </>
  );
}

function createStyles(theme: ClassicTheme) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.paper,
  },
  watermark: {
    position: 'absolute',
    right: -18,
    top: 66,
    zIndex: 0,
  },
  watermarkText: {
    color: theme.accent,
    opacity: 0.06,
    fontFamily: CLEAR_FONT,
    fontSize: 240,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 20,
  },
  progressRow: {
    width: '100%',
    maxWidth: 400,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    color: theme.accent,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
    fontFamily: CLEAR_FONT,
  },
  progressHint: {
    color: theme.inkSoft,
    fontSize: 12,
    fontFamily: CLEAR_FONT,
  },
  progressTrack: {
    width: '100%',
    maxWidth: 400,
    height: 6,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: theme.track,
    marginBottom: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: theme.accent,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    marginBottom: 14,
    backgroundColor: theme.card,
    borderColor: theme.border,
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    elevation: 0,
    shadowColor: 'transparent',
  },
  cardContent: {
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  seal: {
    alignSelf: 'center',
    backgroundColor: theme.accent,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  sealText: {
    color: theme.card,
    fontSize: 12,
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardTitle: {
    marginTop: 0,
    color: theme.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 33,
    textAlign: 'center',
    letterSpacing: 0,
  },
  cardHint: {
    marginTop: 8,
    color: theme.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  options: {
    gap: 10,
    marginTop: 18,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.optionBorder,
    backgroundColor: theme.optionBg,
  },
  optionSelected: {
    borderColor: theme.accent,
    backgroundColor: theme.optionSelected,
  },
  pressed: {
    opacity: 0.8,
  },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    marginRight: 10,
  },
  optionLetterSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  optionLetterText: {
    color: theme.accent,
    fontSize: 13,
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
  },
  optionLetterTextSelected: {
    color: theme.card,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    color: theme.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  optionSublabel: {
    marginTop: 4,
    color: theme.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  navRow: {
    width: '100%',
    maxWidth: 400,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    minHeight: 40,
  },
  nextHint: {
    color: theme.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
  },
  resultName: {
    marginTop: 16,
    color: theme.accent,
    fontFamily: CLEAR_FONT,
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },
  resultTagline: {
    marginTop: 6,
    color: theme.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  keywordRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  keyword: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.tagBorder,
    backgroundColor: theme.tagBg,
    color: theme.accentDeep,
    fontFamily: CLEAR_FONT,
    fontSize: 13,
    fontWeight: '700',
  },
  resultHint: {
    marginTop: 14,
    color: theme.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  resultDesc: {
    marginTop: 12,
    color: theme.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'center',
  },
  traitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    marginTop: 14,
  },
  trait: {
    color: theme.accentDeep,
    fontFamily: CLEAR_FONT,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  resultQuote: {
    marginTop: 16,
    color: theme.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 23,
    textAlign: 'center',
  },
  resultActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  actionButton: {
    flex: 1,
  },
  outlinedButton: {
    borderColor: theme.accent,
  },
  buttonLabel: {
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  });
}
