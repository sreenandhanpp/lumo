import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLumoStore } from '../data/store';
import { useHaptics } from '../hooks/useHaptics';
import { HIT_TARGET_MIN, motion, radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TabMeta {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const TAB_META: Record<string, TabMeta> = {
  LibraryTab: {
    label: 'Library',
    icon: 'images-outline',
    activeIcon: 'images',
  },
  SearchTab: {
    label: 'Search',
    icon: 'search-outline',
    activeIcon: 'search',
  },
  CategoriesTab: {
    label: 'Categories',
    icon: 'grid-outline',
    activeIcon: 'grid',
  },
  ProfileTab: {
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
};

/**
 * Floating rounded bottom navigation bar:
 * - Hick's Law: 4 primary tabs + centered 56dp "+" action (5 items max).
 * - Fitts's Law: anchored in thumb zone, >=48dp targets, 8dp spacing.
 * - Von Restorff: "+" button is the single accent-filled control; active tab uses white + accent dot.
 * - Hides on scroll down, returns on scroll up.
 */
export function FloatingTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const { colors, isDark, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const tabBarVisible = useLumoStore((s) => s.tabBarVisible);
  const setAddSheetOpen = useLumoStore((s) => s.setAddSheetOpen);

  const barTranslateY = useSharedValue(0);
  const barOpacity = useSharedValue(1);
  const plusScale = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      barTranslateY.value = tabBarVisible ? 0 : 120;
      barOpacity.value = tabBarVisible ? 1 : 0;
      return;
    }
    barTranslateY.value = withTiming(tabBarVisible ? 0 : 120, {
      duration: motion.normal,
    });
    barOpacity.value = withTiming(tabBarVisible ? 1 : 0, {
      duration: motion.fast,
    });
  }, [tabBarVisible, reduceMotion, barTranslateY, barOpacity]);

  const barAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: barTranslateY.value }],
    opacity: barOpacity.value,
  }));

  const plusAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusScale.value }],
  }));

  const routes = state.routes;
  const leftRoutes = routes.slice(0, 2);
  const rightRoutes = routes.slice(2, 4);

  const renderTab = (route: (typeof routes)[number], indexOffset: number) => {
    const routeIndex = indexOffset;
    const isFocused = state.index === routeIndex;
    const { options } = descriptors[route.key];
    const meta = TAB_META[route.name] ?? {
      label: options.title ?? route.name,
      icon: 'ellipse-outline' as const,
      activeIcon: 'ellipse' as const,
    };

    const onPress = () => {
      haptics.selection();
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    };

    const onLongPress = () => {
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="tab"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={meta.label}
        style={styles.tabItem}
      >
        <Ionicons
          name={isFocused ? meta.activeIcon : meta.icon}
          size={21}
          color={isFocused ? colors.textPrimary : colors.textSecondary}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.tabLabel,
            {
              color: isFocused ? colors.textPrimary : colors.textSecondary,
            },
          ]}
        >
          {meta.label}
        </Text>
        <View
          style={[
            styles.activeDot,
            {
              backgroundColor: isFocused ? colors.accent : 'transparent',
            },
          ]}
        />
      </Pressable>
    );
  };

  return (
    <Animated.View
      pointerEvents={tabBarVisible ? 'box-none' : 'none'}
      style={[
        styles.outer,
        {
          bottom: Math.max(insets.bottom, spacing.md),
        },
        barAnimStyle,
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: colors.tabBarBg,
            borderColor: colors.borderStrong,
          },
        ]}
      >
        {Platform.OS !== 'web' ? (
          <BlurView
            intensity={28}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        <View style={styles.row}>
          {leftRoutes.map((route, i) => renderTab(route, i))}

          <AnimatedPressable
            onPress={() => {
              haptics.medium();
              setAddSheetOpen(true);
            }}
            onPressIn={() => {
              if (!reduceMotion) {
                plusScale.value = withSpring(0.9, motion.spring);
              }
            }}
            onPressOut={() => {
              plusScale.value = reduceMotion
                ? 1
                : withSpring(1, motion.spring);
            }}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            accessibilityHint="Opens camera and gallery choices"
            style={[
              styles.plusButton,
              { backgroundColor: colors.accent },
              plusAnimStyle,
            ]}
          >
            <Ionicons name="add" size={28} color={colors.onAccent} />
          </AnimatedPressable>

          {rightRoutes.map((route, i) => renderTab(route, i + 2))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 40,
  },
  pill: {
    width: '100%',
    maxWidth: 460,
    borderRadius: radius.chip,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  tabItem: {
    flex: 1,
    minHeight: HIT_TARGET_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
  plusButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
