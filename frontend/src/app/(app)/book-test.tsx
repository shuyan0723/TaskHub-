import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { COLORS } from '@/theme';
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
                color={selected ? COLORS.primary : COLORS.textMuted}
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
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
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
              <Card.Content>
                <Text style={styles.cardBadge}>{currentCard.badge}</Text>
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
              <Card.Content>
                <Text style={styles.cardBadge}>第 4 张 · 名人卡</Text>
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
                              color={selected ? COLORS.primary : COLORS.textMuted}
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
                            color={COLORS.textMuted}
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
              <Card.Content>
                <Text style={styles.cardBadge}>第 5 张 · 结果卡</Text>
                <Text variant="titleLarge" style={styles.cardTitle}>
                  你适合读什么书
                </Text>
                {loading ? (
                  <View style={styles.stateBox}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.stateText}>正在为你翻找适合的书…</Text>
                  </View>
                ) : error ? (
                  <View style={styles.stateBox}>
                    <MaterialCommunityIcons
                      name="book-alert-outline"
                      size={34}
                      color={COLORS.textMuted}
                    />
                    <Text style={styles.stateText}>{error}</Text>
                    <Button mode="contained" onPress={retry}>
                      重试
                    </Button>
                    <Button mode="text" onPress={resetTest} style={styles.secondaryButton}>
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
                                color={COLORS.textMuted}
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
                      <Button mode="outlined" onPress={resetTest} style={styles.actionButton}>
                        再测一次
                      </Button>
                      <Button
                        mode="contained"
                        onPress={() => router.back()}
                        style={styles.actionButton}
                      >
                        返回小程序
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
                <Button mode="text" icon="chevron-left" onPress={goBack}>
                  上一张
                </Button>
              ) : (
                <View />
              )}
              {step === 3 && !selectedPersona ? (
                <Button mode="text" icon="refresh" onPress={switchPersonGroup}>
                  换一组
                </Button>
              ) : null}
              {step === 3 && selectedPersona ? (
                <Button
                  mode="text"
                  icon="account-switch-outline"
                  onPress={() => setSelectedPersona(null)}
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
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  progressHint: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  card: {
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 20,
  },
  cardBadge: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  cardTitle: {
    marginTop: 8,
    color: COLORS.text,
    fontWeight: '800',
    lineHeight: 30,
  },
  cardHint: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  options: {
    gap: 10,
    marginTop: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  optionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#eff6ff',
  },
  pressed: {
    opacity: 0.82,
  },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    marginRight: 10,
  },
  optionLetterSelected: {
    backgroundColor: COLORS.primary,
  },
  optionLetterText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  optionLetterTextSelected: {
    color: '#ffffff',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  optionSublabel: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    minHeight: 40,
  },
  nextHint: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  stateBox: {
    alignItems: 'center',
    paddingVertical: 26,
  },
  stateText: {
    marginTop: 10,
    marginBottom: 14,
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  secondaryButton: {
    marginTop: 4,
  },
  keywordRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  keyword: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#eff6ff',
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  personaLine: {
    marginTop: 12,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  resultHint: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  resultBooks: {
    gap: 10,
    marginTop: 14,
  },
  bookCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 14,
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
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  bookTitle: {
    marginTop: 3,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  bookAuthors: {
    marginTop: 2,
    color: COLORS.textMuted,
    fontSize: 11,
  },
  bookReason: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  resultFoot: {
    marginTop: 12,
    color: COLORS.textMuted,
    fontSize: 11,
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
});
