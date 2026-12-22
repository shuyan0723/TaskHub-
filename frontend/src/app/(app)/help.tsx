import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

const HELP_SECTIONS = [
  {
    icon: 'book-search-outline',
    title: '找书与搜索',
    content:
      '首页可以直接搜索书名或作者，也可以通过分类筛选喜欢的类型。点击书籍卡片可以查看详情、简介和标签。',
  },
  {
    icon: 'bookshelf',
    title: '书架与阅读',
    content:
      '在书籍详情页可以把书加入想读、在读或已读。开始阅读后会自动记录当前章节，下次打开会回到上次读到的章节。',
  },
  {
    icon: 'cash-multiple',
    title: '阅读金币',
    content:
      '阅读时会自动累计金币，赚钱页可以查看今日进度、签到和领取阅读任务奖励。蓝色余额卡片可以进入赚钱中心。',
  },
  {
    icon: 'robot-outline',
    title: 'AI 助手',
    content:
      'AI 助手会根据你的书架推荐书、介绍书籍或规划阅读。回答支持流式显示；点击左上角机器人图标可以查看最近的历史对话。',
  },
  {
    icon: 'account-edit-outline',
    title: '个人资料',
    content:
      '在“我的”页面点击头像卡片可以修改头像、昵称和简介。头像上传后会立即刷新。',
  },
  {
    icon: 'shield-check-outline',
    title: '账号与登录',
    content:
      '注册只需要填写用户名、账号和密码，账号可自行设置。登录状态会保存；退出登录需要账号和密码，不会删除书架、阅读进度和金币记录。',
  },
] as const;

export default function HelpScreen() {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '帮助中心',
          headerStyle: { backgroundColor: COLORS.header },
          headerTintColor: '#ffffff',
        }}
      />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      >
        <Text variant="bodyMedium" style={styles.intro}>
          这里整理了 BookHub 常用功能的简单说明。
        </Text>
        {HELP_SECTIONS.map((section) => (
          <Card key={section.title} style={styles.card} mode="outlined">
            <Card.Content>
              <View style={styles.row}>
                <View style={styles.iconBox}>
                  <MaterialCommunityIcons name={section.icon} size={22} color={COLORS.primary} />
                </View>
                <Text variant="titleMedium" style={styles.title}>
                  {section.title}
                </Text>
              </View>
              <Text variant="bodySmall" style={styles.body}>
                {section.content}
              </Text>
            </Card.Content>
          </Card>
        ))}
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
    paddingTop: 16,
  },
  intro: {
    marginBottom: 14,
    color: COLORS.textMuted,
  },
  card: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    marginRight: 10,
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
