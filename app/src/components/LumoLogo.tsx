import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/useTheme';

export interface LumoLogoProps {
  size?: number;
  monochrome?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Minimal geometric Lumo mark:
 * Rounded viewfinder frame with a centered `#FF5B2E` focus dot and top-right glint.
 */
export function LumoLogo({
  size = 32,
  monochrome = false,
  style,
}: LumoLogoProps) {
  const { colors } = useTheme();
  const strokeWidth = Math.max(2, Math.round(size * 0.1));
  const frameRadius = Math.round(size * 0.28);
  const centerDotSize = Math.max(6, Math.round(size * 0.34));
  const glintSize = Math.max(3, Math.round(size * 0.11));
  const glintOffset = Math.max(3, Math.round(size * 0.18));

  const frameColor = monochrome ? '#FFFFFF' : colors.textPrimary;
  const dotColor = monochrome ? '#FFFFFF' : colors.accent;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Lumo logo"
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: frameRadius,
          borderWidth: strokeWidth,
          borderColor: frameColor,
        },
        style,
      ]}
    >
      <View
        style={{
          width: centerDotSize,
          height: centerDotSize,
          borderRadius: centerDotSize / 2,
          backgroundColor: dotColor,
        }}
      />
      <View
        style={[
          styles.glint,
          {
            width: glintSize,
            height: glintSize,
            borderRadius: glintSize / 2,
            backgroundColor: frameColor,
            top: glintOffset - strokeWidth / 2,
            right: glintOffset - strokeWidth / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glint: {
    position: 'absolute',
  },
});
