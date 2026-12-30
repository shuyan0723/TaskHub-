import React, { useEffect } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { useResponsive } from '@/responsive';
import { useColorMode } from '@/themeMode';

type TabItem = {
  name: string;
  path: string;
  title: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
};

const TAB_ITEMS: TabItem[] = [
  { name: 'index', path: '/', title: '首页', icon: 'home-variant-outline' },
  { name: 'ai', path: '/ai', title: 'AI 助手', icon: 'robot-outline' },
  { name: 'rewards', path: '/rewards', title: '赚钱', icon: 'cash-multiple' },
  { name: 'bookshelf', path: '/bookshelf', title: '书架', icon: 'bookshelf' },
  { name: 'profile', path: '/profile', title: '我的', icon: 'account-outline' },
];

function useNormalizedPath() {
  const pathname = usePathname();
  return pathname.replace(/\/+$/, '') || '/';
}

function Sidebar({ compact, width }: { compact: boolean; width: number }) {
  const { colors, isDark, toggleMode } = useColorMode();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const pathname = useNormalizedPath();
  const displayName = user?.nickname || user?.username || '读者';
  const initial = displayName.slice(0, 1).toUpperCase();

  return (
    <View
      style={[
        styles.sidebar,
        compact && styles.sidebarCompact,
        {
          width,
          paddingTop: Math.max(insets.top + 22, 28),
          paddingBottom: Math.max(insets.bottom + 18, 22),
          backgroundColor: colors.surface,
          borderRightColor: colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="BookHub 首页"
        onPress={() => router.replace('/')}
        style={[styles.brandRow, compact && styles.brandRowCompact]}
      >
        <LinearGradient
          colors={isDark ? ['#2563eb', '#4338ca'] : ['#3b82f6', '#4f46e5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.brandMark}
        >
          <MaterialCommunityIcons name="book-open-page-variant-outline" size={22} color="#ffffff" />
        </LinearGradient>
        {!compact ? (
          <View style={styles.brandText}>
            <Text style={[styles.brandName, { color: colors.text }]}>BookHub</Text>
            <Text style={[styles.brandTagline, { color: colors.textMuted }]}>智能阅读推荐</Text>
          </View>
        ) : null}
      </Pressable>

      {!compact ? (
        <Text style={[styles.navSectionLabel, { color: colors.textMuted }]}>导航</Text>
      ) : (
        <View style={styles.railSpacer} />
      )}

      <View style={styles.navList}>
        {TAB_ITEMS.map((item) => {
          const active = pathname === item.path;
          return (
            <Pressable
              key={item.name}
              accessibilityRole="tab"
              accessibilityLabel={item.title}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) {
                  router.replace(item.path);
                }
              }}
              style={({ pressed }) => [
                styles.navItem,
                compact && styles.navItemCompact,
                active && {
                  backgroundColor: isDark ? '#172554' : '#eff6ff',
                },
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={22}
                color={active ? colors.primary : colors.textMuted}
              />
              {!compact ? (
                <Text
                  style={[
                    styles.navLabel,
                    { color: active ? colors.primary : colors.textMuted },
                    active && styles.navLabelActive,
                  ]}
                >
                  {item.title}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sidebarSpacer} />

      {!compact ? (
        <View
          style={[
            styles.sidebarNote,
            {
              backgroundColor: isDark ? '#0f172a' : '#f8fafc',
              borderColor: colors.border,
            },
          ]}
        >
          <MaterialCommunityIcons name="book-heart-outline" size={17} color={colors.primary} />
          <Text style={[styles.sidebarNoteText, { color: colors.textMuted }]}>
            在书页之间，遇见另一种生活
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isDark ? '切换到日间模式' : '切换到夜间模式'}
        onPress={toggleMode}
        style={({ pressed }) => [
          styles.themeButton,
          compact && styles.themeButtonCompact,
          {
            borderColor: colors.border,
            backgroundColor: isDark ? '#111827' : '#ffffff',
          },
          pressed && styles.pressed,
        ]}
      >
        <MaterialCommunityIcons
          name={isDark ? 'white-balance-sunny' : 'weather-night'}
          size={18}
          color={colors.textMuted}
        />
        {!compact ? (
          <Text style={[styles.themeLabel, { color: colors.textMuted }]}>
            {isDark ? '日间模式' : '夜间模式'}
          </Text>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="查看个人资料"
        onPress={() => router.replace('/profile')}
        style={({ pressed }) => [
          styles.userCard,
          compact && styles.userCardCompact,
          {
            backgroundColor: isDark ? '#0f172a' : '#f8fafc',
            borderColor: colors.border,
          },
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            styles.avatar,
            { backgroundColor: isDark ? '#1e3a8a' : '#dbeafe' },
          ]}
        >
          <Text style={[styles.avatarText, { color: isDark ? '#bfdbfe' : '#2563eb' }]}>
            {initial}
          </Text>
        </View>
        {!compact ? (
          <View style={styles.userText}>
            <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={[styles.userAccount, { color: colors.textMuted }]} numberOfLines={1}>
              {user?.username || '读者'}
            </Text>
          </View>
        ) : null}
        {!compact ? (
          <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textMuted} />
        ) : null}
      </Pressable>
    </View>
  );
}

function BottomTabBar() {
  const { colors, isDark } = useColorMode();
  const insets = useSafeAreaInsets();
  const pathname = useNormalizedPath();
  const router = useRouter();

  return (
    <View
      style={[
        styles.tabBar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 6),
        },
      ]}
    >
      {TAB_ITEMS.map((item) => {
        const active = pathname === item.path;
        const color = active ? colors.primary : colors.textMuted;
        return (
          <Pressable
            key={item.name}
            accessibilityRole="tab"
            accessibilityLabel={item.title}
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                router.replace(item.path);
              }
            }}
            style={styles.tabItem}
          >
            <View
              style={[
                styles.tabIconWrap,
                active && { backgroundColor: isDark ? '#172554' : '#eff6ff' },
              ]}
            >
              <MaterialCommunityIcons name={item.icon} size={21} color={color} />
            </View>
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {item.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useColorMode();
  const { isDesktop, showSidebar, sidebarWidth } = useResponsive();
  const pathname = usePathname();
  const isAiPage = (pathname.replace(/\/+$/, '') || '/') === '/ai';
  const isHomePage = (pathname.replace(/\/+$/, '') || '/') === '/';

  // Web 上横向拖动结束后浏览器仍可能派发 click，
  // 导致滑动切换 Tab 时误点卡片。原生端由手势系统取消点击。
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let suppressClick = false;

    const stopClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };

    const onPointerDown = (event: PointerEvent) => {
      tracking = true;
      startX = event.clientX;
      startY = event.clientY;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!tracking || suppressClick) {
        return;
      }
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        suppressClick = true;
        document.addEventListener('click', stopClick, true);
      }
    };

    const endPointer = () => {
      tracking = false;
      if (suppressClick) {
        window.setTimeout(() => {
          document.removeEventListener('click', stopClick, true);
          suppressClick = false;
        }, 120);
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', endPointer, true);
    document.addEventListener('pointercancel', endPointer, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', endPointer, true);
      document.removeEventListener('pointercancel', endPointer, true);
      document.removeEventListener('click', stopClick, true);
    };
  }, []);

  return (
    <View
      style={[
        styles.root,
        !showSidebar && styles.rootMobile,
        { backgroundColor: colors.background },
      ]}
    >
      {showSidebar ? (
        <Sidebar compact={!isDesktop} width={sidebarWidth} />
      ) : null}
      <View style={[styles.contentArea, { backgroundColor: colors.background }]}>
        <View style={[styles.content, (isAiPage || isHomePage) && styles.contentWide]}>
          <TopTabs
            tabBar={() => null}
            screenOptions={{
              swipeEnabled: true,
              animationEnabled: true,
              lazy: false,
              sceneStyle: { backgroundColor: colors.background },
            }}
          >
            {TAB_ITEMS.map((item) => (
              <TopTabs.Screen
                key={item.name}
                name={item.name}
                options={{
                  title: item.title,
                  tabBarIcon: ({ color }) => (
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={22}
                      color={typeof color === 'string' ? color : colors.textMuted}
                    />
                  ),
                }}
              />
            ))}
          </TopTabs>
        </View>
      </View>
      {!showSidebar ? <BottomTabBar /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  rootMobile: {
    flexDirection: 'column',
  },
  contentArea: {
    flex: 1,
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 1400,
  },
  contentWide: {
    maxWidth: '100%',
  },
  sidebar: {
    flexShrink: 0,
    height: '100%',
    paddingHorizontal: 18,
    borderRightWidth: 1,
  },
  sidebarCompact: {
    paddingHorizontal: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginBottom: 24,
  },
  brandRowCompact: {
    justifyContent: 'center',
    paddingHorizontal: 0,
    marginBottom: 18,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    flex: 1,
  },
  brandName: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandTagline: {
    marginTop: 2,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  navSectionLabel: {
    paddingHorizontal: 14,
    marginBottom: 8,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  railSpacer: {
    height: 4,
    marginBottom: 8,
  },
  navList: {
    gap: 5,
  },
  navItem: {
    height: 46,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
  },
  navItemCompact: {
    width: 56,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  navLabelActive: {
    fontWeight: '800',
  },
  sidebarSpacer: {
    flex: 1,
  },
  sidebarNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 10,
  },
  sidebarNoteText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 17,
  },
  themeButton: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  themeButtonCompact: {
    width: 56,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  themeLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  userCard: {
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 9,
    gap: 9,
  },
  userCardCompact: {
    width: 56,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
  },
  userText: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
  },
  userAccount: {
    marginTop: 2,
    fontSize: 11,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 1,
  },
  tabIconWrap: {
    width: 38,
    height: 27,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10.5,
    lineHeight: 14,
    marginTop: 1,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
