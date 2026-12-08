import { BlurView } from 'expo-blur';
import React, { useEffect } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { motion, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

/**
 * Elevated rounded bottom sheet (radius 28) with subtle blur, spring entrance,
 * backdrop tap, swipe-to-dismiss gesture (Jakob's Law), and Android back support.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const { colors, isDark, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(360);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      if (reduceMotion) {
        translateY.value = 0;
        backdropOpacity.value = 1;
      } else {
        backdropOpacity.value = withTiming(1, { duration: motion.normal });
        translateY.value = withSpring(0, motion.sheetSpring);
      }
    } else {
      translateY.value = 360;
      backdropOpacity.value = 0;
    }
  }, [visible, reduceMotion, translateY, backdropOpacity]);

  const dismiss = () => {
    onClose();
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationY > 0) {
        translateY.value = event.translationY;
      }
    })
    .onEnd((event) => {
      if (event.translationY > 90 || event.velocityY > 650) {
        runOnJS(dismiss)();
      } else {
        translateY.value = reduceMotion
          ? 0
          : withSpring(0, motion.sheetSpring);
      }
    });

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close sheet"
          />
        </Animated.View>

        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surfaceOverlay,
                borderColor: colors.borderStrong,
                paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm,
              },
              sheetAnimatedStyle,
            ]}
          >
            {Platform.OS !== 'web' ? (
              <BlurView
                intensity={28}
                tint={isDark ? 'dark' : 'light'}
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            <View style={styles.handleWrap}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.borderStrong },
                ]}
              />
            </View>

            {title ? (
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {title}
              </Text>
            ) : null}

            <View style={styles.body}>{children}</View>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
    paddingTop: spacing.xs,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  title: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  body: {
    paddingHorizontal: spacing.lg,
  },
});
