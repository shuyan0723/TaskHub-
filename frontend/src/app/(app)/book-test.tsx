import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bookTestApi } from '@/api/bookTest';
import { BookCover } from '@/components/BookCover';
import {
  BOOK_PAGE_CARD,
  BOOK_TEST_PERSON_GROUPS,
  PERSONALITY_CARD,
  READING_CARD,
} from '@/constants/bookTest';
import { BOOK_TEST_THEME } from '@/constants/classicThemes';
import { useThemedStyles } from '@/themedStyles';
import type {
  BookTestAnswers,
  BookTestCard,
  BookTestPerson,
  BookTestResult,
  BookTestTrait,
} from '@/types/bookTest';
import { showMessage } from '@/utils/dialogs';
import { getErrorMessage } from '@/utils/error';

const TEST_CARDS: BookTestCard[] = [BOOK_PAGE_CARD, PERSONALITY_CARD, READING_CARD];
const CARD_FIELDS = [
  'bookPageKey',
  'personalityKey',
  'readingPreferenceKey',
] as const;

const CLEAR_FONT = Platform.select({
  web: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", "Helvetica Neue", Arial, sans-serif',
  ios: 'PingFang SC',
  android: 'sans-serif',
  default: 'sans-serif',
});

const CLASSIC = {
  paper: BOOK_TEST_THEME.paper,
  card: BOOK_TEST_THEME.card,
  ink: BOOK_TEST_THEME.ink,
  inkSoft: BOOK_TEST_THEME.inkSoft,
  cinnabar: BOOK_TEST_THEME.accent,
  cinnabarDeep: BOOK_TEST_THEME.accentDeep,
  gold: BOOK_TEST_THEME.gold,
  line: BOOK_TEST_THEME.line,
  optionSelected: BOOK_TEST_THEME.optionSelected,
  optionBg: BOOK_TEST_THEME.optionBg,
  optionBorder: BOOK_TEST_THEME.optionBorder,
  border: BOOK_TEST_THEME.border,
  track: BOOK_TEST_THEME.track,
  tagBg: BOOK_TEST_THEME.tagBg,
  tagBorder: BOOK_TEST_THEME.tagBorder,
} as const;

export default function BookTestScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<BookTestAnswers>>({});
  const [personGroupIndex, setPersonGroupIndex] = useState(0);
  const [selectedPersona, setSelectedPersona] = useState<BookTestPerson | null>(null);
  const [result, setResult] = useState<BookTestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentCard = step < 3 ? TEST_CARDS[step] : null;
  const currentField = step < 3 ? CARD_FIELDS[step] : null;
  const people = BOOK_TEST_PERSON_GROUPS[personGroupIndex];
  const progress = (Math.min(step + 1, 5) / 5) * 100;

  function selectCardOption(field: (typeof CARD_FIELDS)[number], optionKey: string) {
    setAnswers((prev) => ({ ...prev, [field]: optionKey }));
    setStep((prev) => Math.min(prev + 1, 3));
  }

  function goBack() {
    if (step <= 0 || step >= 4) {
      return;
    }
    if (step === 3) {
      setSelectedPersona(null);
    }
    setStep(step - 1);
  }

  function switchPersonGroup() {
    setPersonGroupIndex((prev) => (prev + 1) % BOOK_TEST_PERSON_GROUPS.length);
    setSelectedPersona(null);
  }

  async function submit(nextAnswers: BookTestAnswers) {
    setStep(4);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await bookTestApi.recommend(nextAnswers);
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err, '生成书单失败，请稍后重试'));
    } finally {
      setLoading(false);
    }
  }

  function selectTrait(trait: BookTestTrait) {
    if (!selectedPersona) {
      return;
    }
    if (!answers.bookPageKey || !answers.personalityKey || !answers.readingPreferenceKey) {
      showMessage('答案不完整', '请返回重新选择');
      return;
    }
    const nextAnswers: BookTestAnswers = {
      bookPageKey: answers.bookPageKey,
      personalityKey: answers.personalityKey,
      readingPreferenceKey: answers.readingPreferenceKey,
      personaKey: selectedPersona.key,
      traitKey: trait.key,
    };
    setAnswers(nextAnswers);
    void submit(nextAnswers);
  }

  function retry() {
    if (
      !answers.bookPageKey
      || !answers.personalityKey
      || !answers.readingPreferenceKey
      || !answers.personaKey
      || !answers.traitKey
    ) {
      showMessage('答案不完整', '请返回重新选择');
      setStep(0);
      return;
    }
    void submit(answers as BookTestAnswers);
  }

  function resetTest() {
    setStep(0);
    setAnswers({});
    setSelectedPersona(null);
    setPersonGroupIndex(0);
    setResult(null);
    setError(null);
    setLoading(false);
  }

  function renderOptions(
    card: BookTestCard,
    field: (typeof CARD_FIELDS)[number],
  ) {
    const selectedKey = answers[field];
    return (
      <View style={styles.options}>
        {card.options.map((option, index) => {
          const selected = selectedKey === option.key;
          return (
            <Pressable
              key={option.key}
              onPress={() => selectCardOption(field, option.key)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.option,
                selected && styles.optionSelected,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.optionLetter, selected && styles.optionLetterSelected]}>
                <Text style={[styles.optionLetterText, selected && styles.optionLetterTextSelected]}>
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
                color={selected ? CLASSIC.cinnabar : CLASSIC.inkSoft}
              />
            </Pressable>
          );
        })}
      </View>
    );
  }

  const selectedTraitLabel = selectedPersona?.traits.find(
    (trait) => trait.key === answers.traitKey,
  )?.label;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '测测你适合读什么书',
          headerStyle: { backgroundColor: CLASSIC.paper },
          headerTintColor: CLASSIC.ink,
          headerTitleStyle: { fontFamily: CLEAR_FONT, fontWeight: '700' },
          headerShadowVisible: false,
        }}
      />
      <View style={styles.screen}>
        <View pointerEvents="none" style={styles.watermark}>
          <Text style={styles.watermarkText}>书</Text>
        </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            {
              justifyContent: step === 4 ? 'flex-start' : 'center',
              paddingBottom: insets.bottom + 32,
            },
          ]}
        >
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              {step < 3 ? `第 ${step + 1} / 5 张` : step === 3 ? '第 4 / 5 张' : '结果卡'}
            </Text>
            <Text style={styles.progressHint}>
              {step < 3 ? '点击选项进入下一张' : step === 3 ? '选一位你想靠近的人' : '你的专属书单'}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>

          {currentCard && currentField ? (
            <Card style={styles.card} mode="outlined">
              <Card.Content style={styles.cardContent}>
                <View style={styles.seal}>
                  <Text style={styles.sealText}>{currentCard.badge}</Text>
                </View>
                <Text variant="titleLarge" style={styles.cardTitle}>
                  {currentCard.title}
                </Text>
                {currentCard.hint ? (
                  <Text style={styles.cardHint}>{currentCard.hint}</Text>
                ) : null}
                {renderOptions(currentCard, currentField)}
              </Card.Content>
            </Card>
          ) : null}

          {step === 3 ? (
            <Card style={styles.card} mode="outlined">
              <Card.Content style={styles.cardContent}>
                <View style={styles.seal}>
                  <Text style={styles.sealText}>第 4 张 · 名人卡</Text>
                </View>
                {selectedPersona ? (
                  <>
                    <Text variant="titleLarge" style={styles.cardTitle}>
                      你最喜欢 {selectedPersona.name} 的什么？
                    </Text>
                    <Text style={styles.cardHint}>
                      选一个最打动你的特质，看看它会把你带向哪些书
                    </Text>
                    <View style={styles.options}>
                      {selectedPersona.traits.map((trait, index) => {
                        const selected = answers.traitKey === trait.key;
                        return (
                          <Pressable
                            key={trait.key}
                            onPress={() => selectTrait(trait)}
                            accessibilityRole="button"
                            accessibilityLabel={trait.label}
                            accessibilityState={{ selected }}
                            style={({ pressed }) => [
                              styles.option,
                              selected && styles.optionSelected,
                              pressed && styles.pressed,
                            ]}
                          >
                            <View style={[styles.optionLetter, selected && styles.optionLetterSelected]}>
                              <Text style={[styles.optionLetterText, selected && styles.optionLetterTextSelected]}>
                                {String.fromCharCode(65 + index)}
                              </Text>
                            </View>
                            <View style={styles.optionTextWrap}>
                              <Text style={styles.optionLabel}>{trait.label}</Text>
                            </View>
                            <MaterialCommunityIcons
                              name={selected ? 'check-circle' : 'chevron-right'}
                              size={20}
                              color={selected ? CLASSIC.cinnabar : CLASSIC.inkSoft}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                ) : (
                  <>
                    <Text variant="titleLarge" style={styles.cardTitle}>
                      你想靠近谁？
                    </Text>
                    <Text style={styles.cardHint}>
                      先选一位你欣赏的名人，再告诉书单你最喜欢 TA 的什么
                    </Text>
                    <View style={styles.options}>
                      {people.map((person, index) => (
                        <Pressable
                          key={person.key}
                          onPress={() => setSelectedPersona(person)}
                          accessibilityRole="button"
                          accessibilityLabel={person.name}
                          style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                        >
                          <View style={styles.optionLetter}>
                            <Text style={styles.optionLetterText}>
                              {String.fromCharCode(65 + index)}
                            </Text>
                          </View>
                          <View style={styles.optionTextWrap}>
                            <Text style={styles.optionLabel}>{person.name}</Text>
                            <Text style={styles.optionSublabel}>{person.tagline}</Text>
                          </View>
                          <MaterialCommunityIcons
                            name="chevron-right"
                            size={20}
                            color={CLASSIC.inkSoft}
                          />
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
              </Card.Content>
            </Card>
          ) : null}

          {step === 4 ? (
            <Card style={styles.card} mode="outlined">
              <Card.Content style={styles.cardContent}>
                <View style={styles.seal}>
                  <Text style={styles.sealText}>第 5 张 · 结果卡</Text>
                </View>
                <Text variant="titleLarge" style={styles.cardTitle}>
                  你适合读什么书
                </Text>
                {loading ? (
                  <View style={styles.stateBox}>
                    <ActivityIndicator size="large" color={CLASSIC.cinnabar} />
                    <Text style={styles.stateText}>正在为你翻找适合的书…</Text>
                  </View>
                ) : error ? (
                  <View style={styles.stateBox}>
                    <MaterialCommunityIcons
                      name="book-alert-outline"
                      size={34}
                      color={CLASSIC.inkSoft}
                    />
                    <Text style={styles.stateText}>{error}</Text>
                    <Button
                      mode="contained"
                      onPress={retry}
                      buttonColor={CLASSIC.cinnabar}
                      textColor={CLASSIC.card}
                      labelStyle={styles.buttonLabel}
                    >
                      重试
                    </Button>
                    <Button
                      mode="text"
                      onPress={resetTest}
                      style={styles.secondaryButton}
                      textColor={CLASSIC.cinnabarDeep}
                      labelStyle={styles.buttonLabel}
                    >
                      重新测试
                    </Button>
                  </View>
                ) : result ? (
                  <>
                    {result.keywords.length > 0 ? (
                      <View style={styles.keywordRow}>
                        {result.keywords.map((keyword) => (
                          <Text key={keyword} style={styles.keyword}>
                            {keyword}
                          </Text>
                        ))}
                      </View>
                    ) : null}
                    {selectedPersona ? (
                      <Text style={styles.personaLine}>
                        精神同频人物：{selectedPersona.name}
                        {selectedTraitLabel ? ` · ${selectedTraitLabel}` : ''}
                      </Text>
                    ) : null}
                    <Text style={styles.resultHint}>
                      根据你的书页、性格、阅读期待和欣赏的人物综合推荐
                    </Text>
                    <View style={styles.resultBooks}>
                      {result.books.map((item, index) => (
                        <Pressable
                          key={item.book.id}
                          onPress={() => router.push(`/book/${item.book.id}`)}
                          accessibilityRole="button"
                          accessibilityLabel={`查看${item.book.title}`}
                          style={({ pressed }) => [pressed && styles.pressed]}
                        >
                          <Card style={styles.bookCard} mode="outlined">
                            <Card.Content style={styles.bookRow}>
                              <BookCover
                                book={item.book}
                                width={62}
                                height={86}
                                radius={8}
                                compact
                              />
                              <View style={styles.bookInfo}>
                                <Text style={styles.bookIndex}>推荐 {index + 1}</Text>
                                <Text style={styles.bookTitle} numberOfLines={1}>
                                  {item.book.title}
                                </Text>
                                <Text style={styles.bookAuthors} numberOfLines={1}>
                                  {item.book.authors.length > 0
                                    ? item.book.authors.join(' / ')
                                    : '未知作者'}
                                </Text>
                                <Text style={styles.bookReason}>{item.reason}</Text>
                              </View>
                              <MaterialCommunityIcons
                                name="chevron-right"
                                size={20}
                                color={CLASSIC.inkSoft}
                              />
                            </Card.Content>
                          </Card>
                        </Pressable>
                      ))}
                    </View>
                    {result.books.length === 0 ? (
                      <Text style={styles.stateText}>暂时没有找到合适的书，请稍后再试</Text>
                    ) : (
                      <Text style={styles.resultFoot}>
                        点击书籍可查看详情，继续阅读会记录到你的书架
                      </Text>
                    )}
                    <View style={styles.resultActions}>
                      <Button
                        mode="outlined"
                        onPress={resetTest}
                        style={[styles.actionButton, styles.outlinedButton]}
                        textColor={CLASSIC.cinnabarDeep}
                        labelStyle={styles.buttonLabel}
                      >
                        再测一次
                      </Button>
                      <Button
                        mode="contained"
                        onPress={() => router.back()}
                        style={styles.actionButton}
                        buttonColor={CLASSIC.cinnabar}
                        textColor={CLASSIC.card}
                        labelStyle={styles.buttonLabel}
                      >
                        返回趣味测试
                      </Button>
                    </View>
                  </>
                ) : null}
              </Card.Content>
            </Card>
          ) : null}

          {step < 4 ? (
            <View style={styles.navRow}>
              {step > 0 ? (
                <Button
                  mode="text"
                  icon="chevron-left"
                  onPress={goBack}
                  textColor={CLASSIC.cinnabarDeep}
                  labelStyle={styles.buttonLabel}
                >
                  上一张
                </Button>
              ) : (
                <View />
              )}
              {step === 3 && !selectedPersona ? (
                <Button
                  mode="text"
                  icon="refresh"
                  onPress={switchPersonGroup}
                  textColor={CLASSIC.cinnabarDeep}
                  labelStyle={styles.buttonLabel}
                >
                  换一组
                </Button>
              ) : null}
              {step === 3 && selectedPersona ? (
                <Button
                  mode="text"
                  icon="account-switch-outline"
                  onPress={() => setSelectedPersona(null)}
                  textColor={CLASSIC.cinnabarDeep}
                  labelStyle={styles.buttonLabel}
                >
                  重选人物
                </Button>
              ) : null}
              {step < 3 ? (
                <Text style={styles.nextHint}>选好后自动进入下一张</Text>
              ) : null}
            </View>
          ) : null}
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
  watermark: {
    position: 'absolute',
    right: -18,
    top: 66,
    zIndex: 0,
  },
  watermarkText: {
    color: CLASSIC.cinnabar,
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
    color: CLASSIC.cinnabar,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0,
    fontFamily: CLEAR_FONT,
  },
  progressHint: {
    color: CLASSIC.inkSoft,
    fontSize: 12,
    fontFamily: CLEAR_FONT,
  },
  progressTrack: {
    width: '100%',
    maxWidth: 400,
    height: 6,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: CLASSIC.track,
    marginBottom: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: CLASSIC.cinnabar,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    marginBottom: 14,
    backgroundColor: CLASSIC.card,
    borderColor: CLASSIC.border,
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    elevation: 0,
    shadowColor: 'transparent',
  },
  cardContent: {
    borderWidth: 1,
    borderColor: CLASSIC.line,
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  seal: {
    alignSelf: 'center',
    backgroundColor: CLASSIC.cinnabar,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  sealText: {
    color: CLASSIC.card,
    fontSize: 12,
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardTitle: {
    marginTop: 0,
    color: CLASSIC.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 33,
    textAlign: 'center',
    letterSpacing: 0,
  },
  cardHint: {
    marginTop: 8,
    color: CLASSIC.inkSoft,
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
    borderColor: CLASSIC.optionBorder,
    backgroundColor: CLASSIC.optionBg,
  },
  optionSelected: {
    borderColor: CLASSIC.cinnabar,
    backgroundColor: CLASSIC.optionSelected,
  },
  pressed: {
    opacity: 0.8,
  },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: CLASSIC.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    marginRight: 10,
  },
  optionLetterSelected: {
    backgroundColor: CLASSIC.cinnabar,
    borderColor: CLASSIC.cinnabar,
  },
  optionLetterText: {
    color: CLASSIC.cinnabar,
    fontSize: 13,
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
  },
  optionLetterTextSelected: {
    color: CLASSIC.card,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    color: CLASSIC.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  optionSublabel: {
    marginTop: 4,
    color: CLASSIC.inkSoft,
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
    color: CLASSIC.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
  },
  stateBox: {
    alignItems: 'center',
    paddingVertical: 26,
  },
  stateText: {
    marginTop: 10,
    marginBottom: 14,
    color: CLASSIC.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  secondaryButton: {
    marginTop: 4,
  },
  keywordRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  keyword: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: CLASSIC.tagBg,
    borderWidth: 1,
    borderColor: CLASSIC.tagBorder,
    color: CLASSIC.cinnabarDeep,
    fontFamily: CLEAR_FONT,
    fontSize: 13,
    fontWeight: '700',
  },
  personaLine: {
    marginTop: 12,
    color: CLASSIC.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  resultHint: {
    marginTop: 6,
    color: CLASSIC.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  resultBooks: {
    gap: 10,
    marginTop: 14,
  },
  bookCard: {
    backgroundColor: CLASSIC.optionBg,
    borderColor: CLASSIC.optionBorder,
    borderRadius: 6,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 4,
  },
  bookIndex: {
    color: CLASSIC.cinnabar,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    fontWeight: '700',
  },
  bookTitle: {
    marginTop: 3,
    color: CLASSIC.ink,
    fontFamily: CLEAR_FONT,
    fontSize: 15,
    fontWeight: '700',
  },
  bookAuthors: {
    marginTop: 2,
    color: CLASSIC.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
  },
  bookReason: {
    marginTop: 4,
    color: CLASSIC.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  resultFoot: {
    marginTop: 12,
    color: CLASSIC.inkSoft,
    fontFamily: CLEAR_FONT,
    fontSize: 12,
    textAlign: 'center',
  },
  resultActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  outlinedButton: {
    borderColor: CLASSIC.cinnabar,
  },
  buttonLabel: {
    fontFamily: CLEAR_FONT,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
