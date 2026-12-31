import React, { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS } from '@/theme';
import { useThemedStyles } from '@/themedStyles';

interface AuthScreenProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthScreen({ title, subtitle, children }: AuthScreenProps) {
  const styles = useThemedStyles(baseStyles);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.container,
            isDesktop && styles.containerDesktop,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {isDesktop ? (
            <LinearGradient
              colors={['#9a3412', '#b45309', '#c2410c']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroPanel}
            >
              <View pointerEvents="none" style={styles.heroGlowOne} />
              <View pointerEvents="none" style={styles.heroGlowTwo} />
              <View style={styles.heroBrandRow}>
                <View style={styles.heroBrandMark}>
                  <MaterialCommunityIcons
                    name="book-open-page-variant-outline"
                    size={24}
                    color="#ffffff"
                  />
                </View>
                <Text style={styles.heroBrand}>BookHub</Text>
              </View>
              <Text style={styles.heroKicker}>SMART READING, QUIET MOMENTS</Text>
              <Text style={styles.heroTitle}>在书页之间，{'\n'}遇见另一种生活</Text>
              <Text style={styles.heroSubtitle}>
                把找书、读书和问书，放在同一个安静的空间里。
              </Text>
              <View style={styles.heroPills}>
                <Text style={styles.heroPill}>1,484 本公版书</Text>
                <Text style={styles.heroPill}>AI 阅读助手</Text>
                <Text style={styles.heroPill}>跨端同步</Text>
              </View>
              <View style={styles.heroQuote}>
                <MaterialCommunityIcons name="format-quote-open" size={22} color="rgba(255,255,255,0.55)" />
                <Text style={styles.heroQuoteText}>
                  阅读，让时间有了回声。
                </Text>
              </View>
          </LinearGradient>
          ) : null}

          <View style={[styles.formPanel, isDesktop && styles.formPanelDesktop]}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  containerDesktop: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 28,
    paddingHorizontal: 36,
    paddingVertical: 48,
  },
  heroPanel: {
    flex: 1,
    minHeight: 620,
    borderRadius: 30,
    padding: 46,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  heroGlowOne: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: 'rgba(255,255,255,0.10)',
    right: -160,
    top: -170,
  },
  heroGlowTwo: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255,255,255,0.07)',
    left: -120,
    bottom: -150,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 54,
  },
  heroBrandMark: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroBrand: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroKicker: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.6,
    marginBottom: 14,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 40,
    lineHeight: 54,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  heroSubtitle: {
    marginTop: 18,
    maxWidth: 420,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 15,
    lineHeight: 25,
  },
  heroPills: {
    marginTop: 30,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroPill: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroQuote: {
    marginTop: 54,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    maxWidth: 400,
  },
  heroQuoteText: {
    flex: 1,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    lineHeight: 22,
  },
  formPanel: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      web: {
        boxShadow: '0 18px 54px rgba(43, 29, 22, 0.08)',
      },
      default: {
        shadowColor: '#2b1d16',
        shadowOpacity: 0.1,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
      },
    }),
  },
  formPanelDesktop: {
    width: 430,
    maxWidth: 430,
    paddingHorizontal: 38,
    paddingVertical: 44,
  },
  mobileBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 24,
  },
  mobileBrandMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileBrand: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  title: {
    textAlign: 'center',
    fontWeight: '800',
    color: COLORS.text,
    fontSize: 26,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 28,
    color: COLORS.textMuted,
  },
});
