import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet, Button, LumoLogo } from '../components';
import { ONBOARDING_COLLAGE_MODULES } from '../data/seed';
import { useLumoStore } from '../data/store';
import { useHaptics } from '../hooks';
import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/**
 * OnboardingScreen (shown once)
 * - Photo-collage background built from offline bundled sample images.
 * - Strictly 2 font weights on screen (700 bold + 400 regular).
 * - Contextual permission request after tapping "Get Started".
 */
export function OnboardingScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const completeOnboarding = useLumoStore((s) => s.completeOnboarding);
  const [permissionSheetOpen, setPermissionSheetOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const handleGetStarted = () => {
    haptics.light();
    setPermissionSheetOpen(true);
  };

  const handleGrantPermissions = async () => {
    setRequesting(true);
    try {
      await ImagePicker.requestCameraPermissionsAsync();
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    } finally {
      setRequesting(false);
      setPermissionSheetOpen(false);
      haptics.success();
      completeOnboarding();
    }
  };

  const handleSkipPermissions = () => {
    setPermissionSheetOpen(false);
    completeOnboarding();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Offline sample photo collage background */}
      <View style={styles.collageGrid} pointerEvents="none">
        <View style={styles.collageColumn}>
          <Image
            source={ONBOARDING_COLLAGE_MODULES[0]}
            style={[styles.collageTile, styles.tileTall]}
            contentFit="cover"
          />
          <Image
            source={ONBOARDING_COLLAGE_MODULES[1]}
            style={[styles.collageTile, styles.tileMedium]}
            contentFit="cover"
          />
          <Image
            source={ONBOARDING_COLLAGE_MODULES[2]}
            style={[styles.collageTile, styles.tileShort]}
            contentFit="cover"
          />
        </View>
        <View style={[styles.collageColumn, styles.columnOffset]}>
          <Image
            source={ONBOARDING_COLLAGE_MODULES[3]}
            style={[styles.collageTile, styles.tileMedium]}
            contentFit="cover"
          />
          <Image
            source={ONBOARDING_COLLAGE_MODULES[4]}
            style={[styles.collageTile, styles.tileTall]}
            contentFit="cover"
          />
          <Image
            source={ONBOARDING_COLLAGE_MODULES[5]}
            style={[styles.collageTile, styles.tileMedium]}
            contentFit="cover"
          />
        </View>
      </View>

      <LinearGradient
        colors={[
          'rgba(10, 10, 10, 0.25)',
          'rgba(10, 10, 10, 0.72)',
          '#0A0A0A',
        ]}
        locations={[0, 0.52, 0.86]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View
        style={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, spacing.lg) + spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <LumoLogo size={26} monochrome />
          <Text style={styles.brandName}>Lumo</Text>
        </View>

        <View style={styles.bottomBlock}>
          <Text style={styles.headline}>
            Capture it.{'\n'}Label it.{'\n'}Find it.
          </Text>
          <Text style={styles.subtext}>
            Everything stays on your device.
          </Text>

          <Button
            label="Get Started"
            onPress={handleGetStarted}
            variant="primary"
            fullWidth
            style={styles.cta}
            accessibilityLabel="Get Started"
            accessibilityHint="Opens permission setup to start capturing and labeling photos"
          />
        </View>
      </View>

      <BottomSheet
        visible={permissionSheetOpen}
        onClose={handleSkipPermissions}
        title="Camera & Photo Access"
      >
        <View style={styles.permissionList}>
          <View
            style={[
              styles.permissionRow,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name="camera-outline"
              size={22}
              color={colors.accentText}
            />
            <View style={styles.permissionCopy}>
              <Text
                style={[styles.permissionTitle, { color: colors.textPrimary }]}
              >
                Take photos directly
              </Text>
              <Text
                style={[
                  styles.permissionDesc,
                  { color: colors.textSecondary },
                ]}
              >
                Capture receipts, notes, or moments into Lumo's private folder.
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.permissionRow,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name="images-outline"
              size={22}
              color={colors.accentText}
            />
            <View style={styles.permissionCopy}>
              <Text
                style={[styles.permissionTitle, { color: colors.textPrimary }]}
              >
                Import from your gallery
              </Text>
              <Text
                style={[
                  styles.permissionDesc,
                  { color: colors.textSecondary },
                ]}
              >
                Zero uploads, zero accounts. Only local copies are stored.
              </Text>
            </View>
          </View>
        </View>

        <Button
          label="Allow Camera & Photos"
          onPress={handleGrantPermissions}
          loading={requesting}
          fullWidth
          style={styles.allowBtn}
        />
        <Button
          label="Maybe later"
          onPress={handleSkipPermissions}
          variant="ghost"
          fullWidth
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  collageGrid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.lg,
    opacity: 0.72,
  },
  collageColumn: {
    flex: 1,
    gap: spacing.sm,
  },
  columnOffset: {
    marginTop: spacing.xl,
  },
  collageTile: {
    width: '100%',
    borderRadius: radius.card,
  },
  tileTall: {
    height: 230,
  },
  tileMedium: {
    height: 175,
  },
  tileShort: {
    height: 140,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  bottomBlock: {
    marginBottom: spacing.sm,
  },
  headline: {
    color: '#FFFFFF',
    fontSize: typography.display.fontSize,
    lineHeight: typography.display.lineHeight,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    marginBottom: spacing.sm,
  },
  subtext: {
    color: 'rgba(255, 255, 255, 0.76)',
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: typography.body.fontWeight,
    marginBottom: spacing.lg,
  },
  cta: {
    marginBottom: spacing.xs,
  },
  permissionList: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.input,
    borderWidth: 1,
  },
  permissionCopy: {
    flex: 1,
  },
  permissionTitle: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
    marginBottom: 2,
  },
  permissionDesc: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '400',
  },
  allowBtn: {
    marginBottom: spacing.xs,
  },
});
