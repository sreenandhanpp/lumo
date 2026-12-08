import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface StatBlockProps {
  value: string | number;
  label: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Metric block for the Profile header's 3-stat row (Photos, Categories, Tags).
 */
export function StatBlock({ value, label, style }: StatBlockProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityLabel={`${value} ${label}`}
    >
      <Text
        style={[styles.value, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text
        style={[styles.label, { color: colors.textSecondary }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
  },
  value: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  label: {
    marginTop: spacing.xxs,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: typography.caption.fontWeight,
  },
});
