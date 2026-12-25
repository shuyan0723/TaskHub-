import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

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
          <Text style={styles.intro}>BookHub 小程序中心</Text>
          <Text style={styles.introHint}>用一个轻松的小测试，找到下一本适合你的书</Text>

          <Card style={styles.featureCard} mode="outlined">
            <Card.Content style={styles.featureContent}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={34}
                  color={COLORS.primary}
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
                color={COLORS.textMuted}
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
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  intro: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  introHint: {
    marginTop: 4,
    marginBottom: 16,
    color: COLORS.textMuted,
    fontSize: 12,
  },
  featureCard: {
    marginBottom: 20,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 20,
  },
  featureContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
  },
  featureTitle: {
    marginTop: 16,
    color: COLORS.text,
    fontWeight: '800',
    textAlign: 'center',
  },
  featureDesc: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 20,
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
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#eff6ff',
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  startButton: {
    marginTop: 20,
    borderRadius: 14,
    alignSelf: 'stretch',
  },
  startButtonContent: {
    paddingVertical: 6,
  },
  sectionTitle: {
    marginBottom: 10,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  moreCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  moreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  moreText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
