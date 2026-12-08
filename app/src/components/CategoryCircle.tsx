import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  DEFAULT_CATEGORY_ICON,
  type CategoryIconName,
} from '../data/categoryIcons';
import { spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface CategoryCircleProps {
  label: string;
  icon?: CategoryIconName;
  imageUri?: string | null;
  selected: boolean;
  onPress: () => void;
  isAllItem?: boolean;
  count?: number;
}

/**
 * Stories-style horizontal category circle with an accent ring when active.
 * Displays the category's icon when empty, or cover photo + subtle icon badge.
 */
export function CategoryCircle({
  label,
  icon = DEFAULT_CATEGORY_ICON,
  imageUri,
  selected,
  onPress,
  isAllItem = false,
  count,
}: CategoryCircleProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={
        count !== undefined ? `${label}, ${count} photos` : label
      }
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.wrapper,
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View
        style={[
          styles.ring,
          {
            borderColor: selected ? colors.accent : colors.borderStrong,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <View
          style={[
            styles.innerCircle,
            { backgroundColor: colors.surfaceRaised },
          ]}
        >
          {isAllItem ? (
            <Ionicons
              name="grid-outline"
              size={22}
              color={selected ? colors.accentText : colors.textPrimary}
            />
          ) : imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.image}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <Ionicons
              name={icon}
              size={24}
              color={selected ? colors.accentText : colors.textPrimary}
            />
          )}
        </View>

        {!isAllItem && imageUri ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.surface,
                borderColor: selected ? colors.accent : colors.borderStrong,
              },
            ]}
          >
            <Ionicons
              name={icon}
              size={11}
              color={selected ? colors.accentText : colors.textPrimary}
            />
          </View>
        ) : null}
      </View>

      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: selected ? colors.textPrimary : colors.textSecondary,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 72,
    alignItems: 'center',
  },
  ring: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  innerCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: spacing.xs,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: typography.caption.fontWeight,
    textAlign: 'center',
    width: '100%',
  },
});
