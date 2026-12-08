import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLumoStore } from '../data/store';
import { HIT_TARGET_MIN, motion, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/**
 * Floating snackbar for system status feedback & 5-second Undo forgiveness.
 * Uses accent-tinted white-on-black surfaces for error states (no second hue).
 */
export function Snackbar({ bottomOffset = 92 }: { bottomOffset?: number }) {
  const { colors, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const snackbar = useLumoStore((s) => s.snackbar);
  const hideSnackbar = useLumoStore((s) => s.hideSnackbar);

  useEffect(() => {
    if (!snackbar) return;
    const timer = setTimeout(() => {
      hideSnackbar();
    }, snackbar.durationMs ?? 3500);
    return () => clearTimeout(timer);
  }, [snackbar, hideSnackbar]);

  if (!snackbar) return null;

  const isError = snackbar.variant === 'error';

  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInDown.duration(motion.fast)}
      exiting={reduceMotion ? undefined : FadeOutDown.duration(motion.fast)}
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, spacing.md) + bottomOffset },
      ]}
    >
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            backgroundColor: isError ? colors.errorBg : colors.surfaceRaised,
            borderColor: isError ? colors.errorBorder : colors.borderStrong,
          },
        ]}
      >
        <Text
          style={[
            styles.message,
            { color: isError ? colors.errorText : colors.textPrimary },
          ]}
          numberOfLines={2}
        >
          {snackbar.message}
        </Text>

        {snackbar.actionLabel && snackbar.onAction ? (
          <Pressable
            onPress={() => {
              const action = snackbar.onAction;
              hideSnackbar();
              action?.();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={snackbar.actionLabel}
            style={styles.actionBtn}
          >
            <Text style={[styles.actionText, { color: colors.accentText }]}>
              {snackbar.actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 50,
    alignItems: 'center',
  },
  toast: {
    width: '100%',
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  message: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  actionBtn: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  actionText: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
});
