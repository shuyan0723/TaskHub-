import React, { useEffect } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

function BottomTabBar() {
  const { colors } = useColorMode();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const pathname = usePathname();
  const router = useRouter();
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';

  return (
    <View
      style={[
        styles.tabBar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: isDesktop ? 16 : Math.max(insets.bottom, 5),
        },
        isDesktop && styles.tabBarDesktop,
        isDesktop && { borderRightColor: colors.border },
      ]}
    >
      {TAB_ITEMS.map((item) => {
        const active = normalizedPath === item.path;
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
            style={[styles.tabItem, isDesktop && styles.tabItemDesktop]}
          >
            <MaterialCommunityIcons name={item.icon} size={24} color={color} />
            <Text
              style={[styles.tabLabel, isDesktop && styles.tabLabelDesktop, { color }]}
              numberOfLines={1}
            >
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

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
        { backgroundColor: colors.background },
        isDesktop && styles.rootDesktop,
      ]}
    >
      <View style={styles.content}>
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
                    size={24}
                    color={typeof color === 'string' ? color : colors.textMuted}
                  />
                ),
              }}
            />
          ))}
        </TopTabs>
      </View>
      <BottomTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  rootDesktop: {
    flexDirection: 'row-reverse',
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabBarDesktop: {
    width: 96,
    flexShrink: 0,
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 6,
    paddingTop: 16,
    paddingHorizontal: 8,
    borderTopWidth: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  tabItemDesktop: {
    flex: 0,
    width: '100%',
    height: 64,
    minHeight: 64,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 1,
  },
  tabLabelDesktop: {
    marginTop: 4,
  },
});
