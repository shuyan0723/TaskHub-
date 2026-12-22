import React from 'react';
import { StyleSheet } from 'react-native';
import { Searchbar } from 'react-native-paper';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

interface BookSearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
}

export function BookSearchBar({ value, onChangeText, placeholder = '搜索书名或作者' }: BookSearchBarProps) {
  const styles = useThemedStyles(baseStyles);
  return (
    <Searchbar
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      onClearIconPress={() => onChangeText('')}
      elevation={0}
      iconColor={COLORS.textMuted}
      style={styles.searchbar}
      inputStyle={styles.input}
      placeholderTextColor={COLORS.textMuted}
      autoCapitalize="none"
      autoCorrect={false}
      searchAccessibilityLabel="搜索书籍"
    />
  );
}

const baseStyles = StyleSheet.create({
  searchbar: {
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: {
    minHeight: 0,
    fontSize: 14,
  },
});
