import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CATEGORY_ICON_OPTIONS,
  type CategoryIconName,
} from '../data/categoryIcons';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface CategoryIconPickerProps {
  selectedIcon: CategoryIconName;
  onSelect: (icon: CategoryIconName) => void;
}

/**
 * Icon selection strip/grid shown when creating or editing a category.
 * Meets Fitts's Law (48dp touch targets, 8dp gaps) and clear non-color-only selection.
 */
export function CategoryIconPicker({
  selectedIcon,
  onSelect,
}: CategoryIconPickerProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        Choose an icon
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}
      >
        {CATEGORY_ICON_OPTIONS.map((opt) => {
          const isSelected = selectedIcon === opt.name;
          return (
            <Pressable
              key={opt.name}
              onPress={() => onSelect(opt.name)}
              accessibilityRole="radio"
              accessibilityLabel={`${opt.label} icon`}
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.iconTile,
                {
                  backgroundColor: isSelected
                    ? colors.accent
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.accent
                    : colors.borderStrong,
                  opacity: pressed ? 0.82 : 1,
                },
              ]}
            >
              <Ionicons
                name={opt.name}
                size={22}
                color={isSelected ? colors.onAccent : colors.textPrimary}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
  },
  label: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: typography.caption.fontWeight,
    marginBottom: spacing.xs,
  },
  row: {
    gap: spacing.xs,
    paddingRight: spacing.sm,
  },
  iconTile: {
    width: HIT_TARGET_MIN,
    height: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
