import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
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
import type { PhotoItem } from '../data/types';

export interface PhotoCardProps {
  photo: PhotoItem;
  categoryName?: string | null;
  variant: 'hero' | 'grid';
  onPress: () => void;
  onLongPress?: () => void;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Photo-first card with bottom gradient overlay and white text directly on the photo.
 * Uses `hero` for the horizontal Recent carousel and `grid` for the 2-column masonry.
 */
export function PhotoCard({
  photo,
  categoryName,
  variant,
  onPress,
  onLongPress,
  selected = false,
  style,
}: PhotoCardProps) {
  const { colors } = useTheme();

  const rawRatio = photo.height > 0 ? photo.width / photo.height : 0.85;
  const clampedAspectRatio = Math.min(1.3, Math.max(0.72, rawRatio));
  const isHero = variant === 'hero';
  const visibleTags = photo.tags.slice(0, isHero ? 3 : 2);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={260}
      accessibilityRole="button"
      accessibilityLabel={`${categoryName ?? 'Uncategorized'} photo. ${
        photo.description || 'No description'
      }`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.card,
        isHero
          ? styles.heroSize
          : { width: '100%', aspectRatio: clampedAspectRatio },
        {
          backgroundColor: colors.surface,
          borderColor: selected ? colors.accent : colors.border,
          borderWidth: selected ? 2 : 1,
          opacity: pressed ? 0.92 : 1,
        },
        style,
      ]}
    >
      <Image
        source={{ uri: photo.uri }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={180}
      />

      <LinearGradient
        colors={['transparent', 'rgba(10, 10, 10, 0.25)', colors.scrimBottom]}
        locations={[0.32, 0.62, 1]}
        style={StyleSheet.absoluteFill}
      />

      {selected ? (
        <View
          style={[
            styles.selectedBadge,
            { backgroundColor: colors.accent },
          ]}
        >
          <Ionicons name="checkmark" size={16} color={colors.onAccent} />
        </View>
      ) : null}

      <View style={[styles.overlayContent, isHero && styles.heroOverlay]}>
        {categoryName ? (
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText} numberOfLines={1}>
              {categoryName}
            </Text>
          </View>
        ) : null}

        {photo.description ? (
          <Text
            style={[styles.description, isHero && styles.heroDescription]}
            numberOfLines={isHero ? 2 : 2}
          >
            {photo.description}
          </Text>
        ) : null}

        {visibleTags.length > 0 ? (
          <View style={styles.tagRow}>
            {visibleTags.map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagText} numberOfLines={1}>
                  #{tag}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    overflow: 'hidden',
    position: 'relative',
  },
  heroSize: {
    width: 288,
    height: 224,
  },
  selectedBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayContent: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
  },
  heroOverlay: {
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
  },
  categoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(10, 10, 10, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    marginBottom: spacing.xs,
  },
  categoryPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  description: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500',
  },
  heroDescription: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xxs,
    marginTop: spacing.xs,
  },
  tagChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: radius.chip,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  tagText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500',
  },
});
