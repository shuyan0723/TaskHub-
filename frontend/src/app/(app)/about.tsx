import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

export default function AboutScreen() {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '关于 BookHub',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      >
        <View style={styles.hero}>
          <View style={styles.logo}>
            <MaterialCommunityIcons name="book-open-page-variant-outline" size={42} color="#ffffff" />
          </View>
          <Text variant="headlineSmall" style={styles.name}>
            BookHub
          </Text>
          <Text variant="bodySmall" style={styles.version}>
            智能阅读推荐平台
          </Text>
        </View>

        <Card style={styles.card} mode="outlined">
          <Card.Content>
            <Text variant="titleMedium" style={styles.title}>
              应用介绍
            </Text>
            <Text variant="bodySmall" style={styles.body}>
              BookHub 是一个面向公版书阅读的移动端应用，提供书籍浏览、书架、阅读器、
              AI 阅读助手、阅读金币、相似书推荐和个人资料管理等功能。
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="outlined">
          <Card.Content>
            <Text variant="titleMedium" style={styles.title}>
              书籍数据
            </Text>
            <Text variant="bodySmall" style={styles.body}>
              书籍内容来自 Project Gutenberg，目前收录约 1440 本公版书，
              其中中文书约 440 本。中文标题、简介、作者和正文已统一处理为简体中文。
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="outlined">
          <Card.Content>
            <Text variant="titleMedium" style={styles.title}>
              技术栈
            </Text>
            <Text variant="bodySmall" style={styles.body}>
              后端：Spring Boot + Spring Security + JWT + PostgreSQL
              手机端：React Native + Expo + TypeScript
              AI：OpenAI 兼容接口，支持流式回答和历史对话
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>
    </>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 24,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  name: {
    marginTop: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  version: {
    marginTop: 4,
    color: COLORS.textMuted,
  },
  card: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text,
  },
  body: {
    marginTop: 10,
    color: '#475569',
    lineHeight: 21,
  },
});
