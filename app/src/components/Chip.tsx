import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  removable?: boolean;
  onRemove?: () => void;
  leftIcon?: React.ReactNode;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Pill-shaped chip (radius 999) supporting selectable and removable modes.
 * Maintains consistent Gestalt similarity and generous 40-48dp hit targets.
 */
export function Chip({
  label,
  selected = false,
  onPress,
  removable = false,
  onRemove,
  leftIcon,
  compact = false,
  style,
  accessibilityLabel,
}: ChipProps) {
  const { colors } = useTheme();

  const backgroundColor = selected ? colors.accent : colors.surfaceRaised;
  const borderColor = selected ? colors.accent : colors.border;
  const textColor = selected ? colors.onAccent : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress ?? (removable ? onRemove : undefined)}
      disabled={!onPress && !onRemove}
      accessibilityRole={removable ? 'button' : 'tab'}
      accessibilityLabel={
        accessibilityLabel ??
        (removable ? `Remove ${label}` : label)
      }
      accessibilityState={{ selected }}
      hitSlop={compact ? 4 : 0}
      style={({ pressed }) => [
        styles.base,
        compact ? styles.compact : styles.regular,
        {
          backgroundColor,
          borderColor,
          opacity: pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
      <Text
        style={[
          styles.label,
          compact && styles.compactLabel,
          { color: textColor },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {removable ? (
        <Pressable
          onPress={onRemove}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Remove tag ${label}`}
          style={styles.removeBtn}
        >
          <Ionicons
            name="close"
            size={14}
            color={selected ? colors.onAccent : colors.textSecondary}
          />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.chip,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  regular: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  compact: {
    minHeight: 28,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  leftIcon: {
    marginRight: spacing.xs,
  },
  label: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: typography.caption.fontWeight,
  },
  compactLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
  removeBtn: {
    marginLeft: spacing.xs,
    padding: 2,
  },
});
