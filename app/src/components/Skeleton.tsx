import React, { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface SkeletonProps {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Low-distraction skeleton pulse (Doherty Threshold: avoids blocking spinners).
 */
export function Skeleton({
  width = '100%',
  height,
  borderRadius = radius.card,
  style,
}: SkeletonProps) {
  const { colors, reduceMotion } = useTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 0.55;
      return;
    }
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.45, { duration: 700, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceRaised,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

/**
 * Home screen loading skeleton matching the stories row, Recent hero card,
 * and 2-column masonry grid.
 */
export function HomeSkeleton() {
  return (
    <View style={styles.homeWrap}>
      <View style={styles.circleRow}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <View key={idx} style={styles.circleItem}>
            <Skeleton width={64} height={64} borderRadius={32} />
            <Skeleton width={48} height={12} borderRadius={6} style={styles.circleLabel} />
          </View>
        ))}
      </View>

      <Skeleton height={220} borderRadius={radius.card} style={styles.hero} />

      <View style={styles.gridRow}>
        <View style={styles.gridCol}>
          <Skeleton height={210} borderRadius={radius.card} />
          <Skeleton height={160} borderRadius={radius.card} style={styles.gridGap} />
        </View>
        <View style={styles.gridCol}>
          <Skeleton height={160} borderRadius={radius.card} />
          <Skeleton height={220} borderRadius={radius.card} style={styles.gridGap} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  homeWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  circleRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  circleItem: {
    alignItems: 'center',
  },
  circleLabel: {
    marginTop: spacing.xs,
  },
  hero: {
    marginBottom: spacing.lg,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  gridCol: {
    flex: 1,
  },
  gridGap: {
    marginTop: spacing.sm,
  },
});
