import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface TabPlaceholderProps {
  title: string;
  subtitle: string;
  icon: IconName;
}

export function TabPlaceholder({ title, subtitle, icon }: TabPlaceholderProps) {
  const styles = useThemedStyles(baseStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 28 }]}>
      <View style={styles.iconBox}>
        <MaterialCommunityIcons name={icon} size={32} color={COLORS.primary} />
      </View>
      <Text variant="headlineSmall" style={styles.title}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={styles.subtitle}>
        {subtitle}
      </Text>
      <View style={styles.notice}>
        <Text variant="bodySmall" style={styles.noticeText}>
          当前为阶段 0 占位页面，后续阶段接入真实内容
        </Text>
      </View>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 24,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 8,
    color: COLORS.textMuted,
    lineHeight: 22,
  },
  notice: {
    marginTop: 24,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noticeText: {
    color: COLORS.textMuted,
  },
});
