import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
  useRoute,
  type CompositeNavigationProp,
  type RouteProp,
} from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import React, { useEffect, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Chip,
  ConfirmDialog,
  LumoLogo,
  SegmentedControl,
  StatBlock,
} from '../components';
import { useLumoStore } from '../data/store';
import type { DefaultCameraBehavior } from '../data/types';
import { useHaptics } from '../hooks';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import type { ThemeMode } from '../theme/tokens';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type ProfileNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'ProfileTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Profile / Settings Screen
 * - Modeled on the profile reference: app avatar/initial + 3-stat row (Photos, Categories, Tags).
 * - Segmented control: "Overview | Settings".
 * - Settings: storage used, zip backup export/import, default camera behavior, theme,
 *   double-confirmed Clear All Data, and explicit 100% offline privacy notice.
 */
export function ProfileScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<ProfileNavProp>();
  const route = useRoute<RouteProp<MainTabParamList, 'ProfileTab'>>();
  const haptics = useHaptics();

  const photos = useLumoStore((s) => s.photos);
  const categories = useLumoStore((s) => s.categories);
  const allTags = useLumoStore((s) => s.allTags);
  const storageBytes = useLumoStore((s) => s.storageBytes);
  const settings = useLumoStore((s) => s.settings);
  const updateSettings = useLumoStore((s) => s.updateSettings);
  const exportBackupZip = useLumoStore((s) => s.exportBackupZip);
  const importBackupZip = useLumoStore((s) => s.importBackupZip);
  const clearAllData = useLumoStore((s) => s.clearAllData);
  const showSnackbar = useLumoStore((s) => s.showSnackbar);
  const setTabBarVisible = useLumoStore((s) => s.setTabBarVisible);

  const [segment, setSegment] = useState<'overview' | 'settings'>(
    route.params?.initialSegment ?? 'overview'
  );
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0);
  const lastScrollY = useRef(0);

  useEffect(() => {
    if (route.params?.initialSegment) {
      setSegment(route.params.initialSegment);
    }
  }, [route.params?.initialSegment]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const dy = y - lastScrollY.current;
    if (y <= 24) setTabBarVisible(true);
    else if (dy > 10) setTabBarVisible(false);
    else if (dy < -6) setTabBarVisible(true);
    lastScrollY.current = y;
  };

  const handleExportBackup = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportBackupZip();
      haptics.success();
      showSnackbar({ message: 'Offline backup archive ready' });
    } catch {
      showSnackbar({
        message: 'Could not export backup zip.',
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImportBackup = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/zip', 'application/json', '*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const imported = await importBackupZip(result.assets[0].uri);
      haptics.success();
      showSnackbar({
        message: `Imported ${imported.photosImported} photos and ${imported.categoriesImported} categories`,
      });
    } catch {
      showSnackbar({
        message: 'Invalid or unreadable backup archive.',
        variant: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  const handleFinalClearAll = async () => {
    setClearStep(0);
    await clearAllData();
    haptics.warning();
    showSnackbar({ message: 'All local photos and labels cleared' });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, spacing.md) + spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md) + 108,
          },
        ]}
      >
        {/* Profile Header + 3-Stat Row */}
        <View style={styles.profileHeader}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <LumoLogo size={38} />
          </View>
          <Text style={[styles.appName, { color: colors.textPrimary }]}>
            Lumo
          </Text>
          <Text style={[styles.appTagline, { color: colors.textSecondary }]}>
            On-device photo memory
          </Text>

          <View
            style={[
              styles.statsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <StatBlock value={photos.length} label="Photos" />
            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />
            <StatBlock value={categories.length} label="Categories" />
            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />
            <StatBlock value={allTags.length} label="Tags" />
          </View>
        </View>

        <SegmentedControl
          value={segment}
          onChange={(next) => {
            haptics.selection();
            setSegment(next);
          }}
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'settings', label: 'Settings' },
          ]}
          style={styles.segmented}
        />

        {segment === 'overview' ? (
          <View style={styles.sectionStack}>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Ionicons
                  name="hardware-chip-outline"
                  size={20}
                  color={colors.accentText}
                />
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                  Device Storage
                </Text>
              </View>
              <Text style={[styles.bigStat, { color: colors.textPrimary }]}>
                {formatBytes(storageBytes)}
              </Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Stored privately in Lumo's local app container across{' '}
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'}.
              </Text>
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Top Tags
              </Text>
              {allTags.length === 0 ? (
                <Text
                  style={[
                    styles.cardSub,
                    styles.emptyTagText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Tags appear here as you label your photos.
                </Text>
              ) : (
                <View style={styles.tagChips}>
                  {allTags.slice(0, 12).map((tag) => (
                    <Chip
                      key={tag}
                      label={`#${tag}`}
                      compact
                      onPress={() =>
                        navigation.navigate('SearchTab', { initialTag: tag })
                      }
                    />
                  ))}
                </View>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.sectionStack}>
            {/* Storage + Backup */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Storage & Backup
              </Text>
              <View style={styles.rowItem}>
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                  Storage used
                </Text>
                <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
                  {formatBytes(storageBytes)}
                </Text>
              </View>

              <Pressable
                onPress={handleExportBackup}
                disabled={exporting}
                accessibilityRole="button"
                accessibilityLabel="Export backup zip"
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    borderTopColor: colors.border,
                    opacity: pressed || exporting ? 0.72 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="archive-outline"
                  size={20}
                  color={colors.textPrimary}
                />
                <Text style={[styles.actionText, { color: colors.textPrimary }]}>
                  {exporting ? 'Preparing zip...' : 'Export backup (.zip)'}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>

              <Pressable
                onPress={handleImportBackup}
                disabled={importing}
                accessibilityRole="button"
                accessibilityLabel="Import backup"
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    borderTopColor: colors.border,
                    opacity: pressed || importing ? 0.72 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="download-outline"
                  size={20}
                  color={colors.textPrimary}
                />
                <Text style={[styles.actionText, { color: colors.textPrimary }]}>
                  {importing ? 'Importing...' : 'Import backup'}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            {/* Camera Default */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Default "+" Action
              </Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Choose what happens when tapping the center "+" button.
              </Text>
              <View style={styles.optionChips}>
                {(
                  [
                    { value: 'ask', label: 'Ask' },
                    { value: 'camera', label: 'Camera' },
                    { value: 'gallery', label: 'Gallery' },
                  ] as Array<{ value: DefaultCameraBehavior; label: string }>
                ).map((item) => (
                  <Chip
                    key={item.value}
                    label={item.label}
                    selected={settings.defaultCameraBehavior === item.value}
                    onPress={() => {
                      haptics.selection();
                      updateSettings({ defaultCameraBehavior: item.value });
                    }}
                  />
                ))}
              </View>
            </View>

            {/* Theme */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Theme
              </Text>
              <View style={styles.optionChips}>
                {(
                  [
                    { value: 'dark', label: 'Dark' },
                    { value: 'light', label: 'Light' },
                    { value: 'system', label: 'System' },
                  ] as Array<{ value: ThemeMode; label: string }>
                ).map((item) => (
                  <Chip
                    key={item.value}
                    label={item.label}
                    selected={settings.theme === item.value}
                    onPress={() => {
                      haptics.selection();
                      updateSettings({ theme: item.value });
                    }}
                  />
                ))}
              </View>
            </View>

            {/* Destructive Clear All */}
            <Pressable
              onPress={() => setClearStep(1)}
              accessibilityRole="button"
              accessibilityLabel="Clear all data"
              style={({ pressed }) => [
                styles.dangerCard,
                {
                  backgroundColor: colors.errorBg,
                  borderColor: colors.errorBorder,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Ionicons
                name="trash-outline"
                size={20}
                color={colors.accent}
              />
              <View style={styles.dangerTextWrap}>
                <Text style={[styles.dangerTitle, { color: colors.errorText }]}>
                  Clear all data
                </Text>
                <Text
                  style={[
                    styles.dangerSub,
                    { color: 'rgba(255, 255, 255, 0.72)' },
                  ]}
                >
                  Permanently erase all local photos, categories, and tags
                </Text>
              </View>
            </Pressable>
          </View>
        )}

        {/* Visible Offline Guarantee */}
        <View
          style={[
            styles.offlineNotice,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={20}
            color={colors.accentText}
          />
          <Text style={[styles.offlineText, { color: colors.textSecondary }]}>
            100% offline — your photos, labels, and searches never leave this
            device. No accounts, no cloud sync, no analytics.
          </Text>
        </View>
      </ScrollView>

      {/* Double Confirmation for Clear All Data */}
      <ConfirmDialog
        visible={clearStep === 1}
        title="Clear all local data?"
        message="This will remove all photos, categories, and tags stored in Lumo."
        confirmLabel="Continue"
        destructive
        onConfirm={() => setClearStep(2)}
        onCancel={() => setClearStep(0)}
      />

      <ConfirmDialog
        visible={clearStep === 2}
        title="Final confirmation"
        message="This cannot be undone unless you exported a backup zip. Delete everything?"
        confirmLabel="Delete Everything"
        destructive
        onConfirm={handleFinalClearAll}
        onCancel={() => setClearStep(0)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  appName: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  appTagline: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
    marginTop: 2,
    marginBottom: spacing.md,
  },
  statsCard: {
    width: '100%',
    borderRadius: radius.card,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  segmented: {
    marginBottom: spacing.lg,
  },
  sectionStack: {
    gap: spacing.md,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardTitle: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  bigStat: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  cardSub: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '400',
    marginTop: spacing.xs,
  },
  emptyTagText: {
    marginTop: spacing.xs,
  },
  tagChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  rowItem: {
    minHeight: HIT_TARGET_MIN - 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '400',
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  actionRow: {
    minHeight: HIT_TARGET_MIN,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  optionChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  dangerCard: {
    minHeight: HIT_TARGET_MIN + 12,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dangerTextWrap: {
    flex: 1,
  },
  dangerTitle: {
    fontSize: typography.body.fontSize,
    fontWeight: '600',
  },
  dangerSub: {
    fontSize: typography.caption.fontSize,
    marginTop: 2,
  },
  offlineNotice: {
    marginTop: spacing.lg,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  offlineText: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
    fontWeight: '400',
  },
});
