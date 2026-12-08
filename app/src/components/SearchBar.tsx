import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, type ComponentRef } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Flat dark-surface search bar (radius 16, min 48dp touch height).
 */
export const SearchBar = forwardRef<ComponentRef<typeof TextInput>, SearchBarProps>(function SearchBar(
  {
    value,
    onChangeText,
    placeholder = 'Search descriptions, tags, categories...',
    autoFocus = false,
    onSubmitEditing,
    onClear,
    style,
    accessibilityLabel = 'Search photos',
  },
  ref
) {
  const { colors } = useTheme();

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <Ionicons
        name="search"
        size={18}
        color={colors.textSecondary}
        style={styles.leadingIcon}
      />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textDisabled}
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel={accessibilityLabel}
        style={[styles.input, { color: colors.textPrimary }]}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={handleClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clearButton}
        >
          <Ionicons
            name="close-circle"
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  leadingIcon: {
    marginRight: spacing.xs,
  },
  input: {
    flex: 1,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: typography.body.fontWeight,
    paddingVertical: spacing.sm,
  },
  clearButton: {
    width: HIT_TARGET_MIN - 8,
    height: HIT_TARGET_MIN - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
