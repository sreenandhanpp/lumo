import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '../components';
import { useLumoStore } from '../data/store';
import { useHaptics, usePhotoPicker } from '../hooks';
import type { RootStackParamList } from '../navigation/types';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/**
 * Add Photo bottom sheet triggered by the floating "+" button.
 * Presents two large thumb-friendly options: "Take photo" and "Choose from gallery"
 * (plus draft recovery when an unsaved label draft exists).
 */
export function AddPhotoSheet() {
  const { colors } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const haptics = useHaptics();
  const { captureWithCamera, pickFromGallery } = usePhotoPicker();

  const addSheetOpen = useLumoStore((s) => s.addSheetOpen);
  const setAddSheetOpen = useLumoStore((s) => s.setAddSheetOpen);
  const draft = useLumoStore((s) => s.draft);
  const defaultBehavior = useLumoStore((s) => s.settings.defaultCameraBehavior);

  const handleTakePhoto = async () => {
    haptics.light();
    setAddSheetOpen(false);
    const assets = await captureWithCamera();
    if (assets && assets.length > 0) {
      navigation.navigate('LabelPhoto', { assets });
    }
  };

  const handlePickGallery = async () => {
    haptics.light();
    setAddSheetOpen(false);
    const assets = await pickFromGallery();
    if (assets && assets.length > 0) {
      navigation.navigate('LabelPhoto', { assets });
    }
  };

  // Respect user's Default Camera Behavior preference when opening "+"
  useEffect(() => {
    if (!addSheetOpen) return;
    if (defaultBehavior === 'camera') {
      handleTakePhoto();
    } else if (defaultBehavior === 'gallery') {
      handlePickGallery();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addSheetOpen, defaultBehavior]);

  if (defaultBehavior !== 'ask') {
    return null;
  }

  const handleResumeDraft = () => {
    haptics.selection();
    setAddSheetOpen(false);
    navigation.navigate('LabelPhoto', { resumeDraft: true });
  };

  return (
    <BottomSheet
      visible={addSheetOpen}
      onClose={() => setAddSheetOpen(false)}
      title="Add to Lumo"
    >
      <View style={styles.optionsGrid}>
        <Pressable
          onPress={handleTakePhoto}
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          accessibilityHint="Opens camera to capture a new photo"
          style={({ pressed }) => [
            styles.optionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.accentMuted },
            ]}
          >
            <Ionicons name="camera" size={26} color={colors.accentText} />
          </View>
          <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
            Take photo
          </Text>
          <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
            Snap with camera
          </Text>
        </Pressable>

        <Pressable
          onPress={handlePickGallery}
          accessibilityRole="button"
          accessibilityLabel="Choose from gallery"
          accessibilityHint="Select one or more photos from your device"
          style={({ pressed }) => [
            styles.optionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.surfaceRaised },
            ]}
          >
            <Ionicons name="images" size={26} color={colors.textPrimary} />
          </View>
          <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
            Choose from gallery
          </Text>
          <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
            Multi-select allowed
          </Text>
        </Pressable>
      </View>

      {draft && draft.assets.length > 0 ? (
        <Pressable
          onPress={handleResumeDraft}
          accessibilityRole="button"
          accessibilityLabel="Resume unsaved draft"
          style={({ pressed }) => [
            styles.draftBanner,
            {
              backgroundColor: colors.surface,
              borderColor: colors.accentBorder,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons
            name="document-text-outline"
            size={20}
            color={colors.accentText}
          />
          <View style={styles.draftTextWrap}>
            <Text style={[styles.draftTitle, { color: colors.textPrimary }]}>
              Resume unsaved draft ({draft.assets.length}{' '}
              {draft.assets.length === 1 ? 'photo' : 'photos'})
            </Text>
            <Text
              style={[styles.draftSub, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {draft.description || 'Tap to finish labeling'}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  optionsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  optionCard: {
    flex: 1,
    minHeight: 144,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: HIT_TARGET_MIN,
    height: HIT_TARGET_MIN,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  optionTitle: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  optionSub: {
    marginTop: 2,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '400',
  },
  draftBanner: {
    marginTop: spacing.md,
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  draftTextWrap: {
    flex: 1,
  },
  draftTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  draftSub: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '400',
  },
});
