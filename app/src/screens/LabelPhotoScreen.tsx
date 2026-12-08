import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet, Button, CategoryIconPicker, Chip, TagInput } from '../components';
import {
  DEFAULT_CATEGORY_ICON,
  inferCategoryIcon,
  type CategoryIconName,
} from '../data/categoryIcons';
import { useLumoStore } from '../data/store';
import type { DraftAsset } from '../data/types';
import { useHaptics } from '../hooks';
import type { RootStackParamList } from '../navigation/types';
import { HIT_TARGET_MIN, motion, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

interface LabelFormValues {
  categoryId: string | null;
  description: string;
  tags: string[];
}

const MAX_DESCRIPTION_LENGTH = 200;

/**
 * LabelPhotoScreen
 * - Hick's Law: strictly 3 fields (Category, Description, Tags).
 * - Fitts's Law: sticky Save + Skip footer in the bottom thumb zone.
 * - Postel's Law: auto-saves an unsaved draft if the user exits early.
 * - Peak-End Rule: checkmark morph + success haptic upon saving.
 */
export function LabelPhotoScreen() {
  const { colors, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'LabelPhoto'>>();
  const haptics = useHaptics();

  const categories = useLumoStore((s) => s.categories);
  const allTags = useLumoStore((s) => s.allTags);
  const photos = useLumoStore((s) => s.photos);
  const draft = useLumoStore((s) => s.draft);
  const saveDraft = useLumoStore((s) => s.saveDraft);
  const addPhotos = useLumoStore((s) => s.addPhotos);
  const updatePhoto = useLumoStore((s) => s.updatePhoto);
  const createCategory = useLumoStore((s) => s.createCategory);
  const showSnackbar = useLumoStore((s) => s.showSnackbar);

  const editingPhoto = useMemo(
    () =>
      route.params?.photoId
        ? photos.find((p) => p.id === route.params.photoId) ?? null
        : null,
    [photos, route.params?.photoId]
  );

  const assets: DraftAsset[] = useMemo(() => {
    if (editingPhoto) {
      return [
        {
          uri: editingPhoto.uri,
          width: editingPhoto.width,
          height: editingPhoto.height,
          sizeBytes: editingPhoto.sizeBytes,
        },
      ];
    }
    if (route.params?.resumeDraft && draft?.assets?.length) {
      return draft.assets;
    }
    return route.params?.assets ?? [];
  }, [editingPhoto, route.params, draft]);

  const initialValues: LabelFormValues = useMemo(() => {
    if (editingPhoto) {
      return {
        categoryId: editingPhoto.categoryId,
        description: editingPhoto.description,
        tags: editingPhoto.tags,
      };
    }
    if (route.params?.resumeDraft && draft) {
      return {
        categoryId: draft.categoryId,
        description: draft.description,
        tags: draft.tags,
      };
    }
    return {
      categoryId: categories[0]?.id ?? null,
      description: '',
      tags: [],
    };
  }, [editingPhoto, route.params?.resumeDraft, draft, categories]);

  const { control, handleSubmit, watch, setValue } = useForm<LabelFormValues>({
    defaultValues: initialValues,
  });

  const watchedValues = watch();
  const savedOrSkippedRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [showSavedPeak, setShowSavedPeak] = useState(false);

  const [newCatSheetOpen, setNewCatSheetOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] =
    useState<CategoryIconName>(DEFAULT_CATEGORY_ICON);
  const [iconManuallyChosen, setIconManuallyChosen] = useState(false);

  // Auto-save draft if user leaves without saving/skipping (only in create flow)
  useEffect(() => {
    if (editingPhoto) return;
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      if (savedOrSkippedRef.current || assets.length === 0) return;
      saveDraft({
        assets,
        categoryId: watchedValues.categoryId,
        description: watchedValues.description,
        tags: watchedValues.tags,
        updatedAt: Date.now(),
      });
    });
    return unsubscribe;
  }, [editingPhoto, navigation, assets, watchedValues, saveDraft]);

  const finishWithPeakCelebration = (message: string) => {
    haptics.success();
    setShowSavedPeak(true);
    setTimeout(() => {
      setShowSavedPeak(false);
      showSnackbar({ message, durationMs: 2400 });
      navigation.goBack();
    }, reduceMotion ? 120 : 480);
  };

  const onSubmit = async (values: LabelFormValues) => {
    if (assets.length === 0 || isSaving) return;
    setIsSaving(true);
    savedOrSkippedRef.current = true;
    try {
      if (editingPhoto) {
        await updatePhoto(editingPhoto.id, {
          categoryId: values.categoryId,
          description: values.description,
          tags: values.tags,
        });
        finishWithPeakCelebration('Labels updated');
      } else {
        await addPhotos(
          assets.map((asset) => ({
            uri: asset.uri,
            width: asset.width,
            height: asset.height,
            sizeBytes: asset.sizeBytes,
            categoryId: values.categoryId,
            description: values.description,
            tags: values.tags,
          }))
        );
        finishWithPeakCelebration(
          assets.length === 1
            ? 'Saved to your local library'
            : `Saved ${assets.length} photos to library`
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkipForNow = async () => {
    if (assets.length === 0 || isSaving) return;
    setIsSaving(true);
    savedOrSkippedRef.current = true;
    try {
      if (editingPhoto) {
        navigation.goBack();
        return;
      }
      await addPhotos(
        assets.map((asset) => ({
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          sizeBytes: asset.sizeBytes,
          categoryId: watchedValues.categoryId,
          description: '',
          tags: [],
        }))
      );
      haptics.light();
      showSnackbar({ message: 'Saved without labels', durationMs: 2400 });
      navigation.goBack();
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = await createCategory(trimmed, newCategoryIcon);
    setValue('categoryId', created.id);
    setNewCategoryName('');
    setNewCategoryIcon(DEFAULT_CATEGORY_ICON);
    setIconManuallyChosen(false);
    setNewCatSheetOpen(false);
    haptics.selection();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, spacing.md) + spacing.xs },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[
            styles.backBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>
          {editingPhoto ? 'Edit Labels' : 'Label Photo'}
        </Text>

        <View style={styles.topSpacer}>
          {assets.length > 1 ? (
            <Text style={[styles.countBadge, { color: colors.textSecondary }]}>
              {activeIndex + 1}/{assets.length}
            </Text>
          ) : null}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Large Photo Preview */}
        {assets.length > 1 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const w = e.nativeEvent.layoutMeasurement.width || 1;
              setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / w));
            }}
            style={styles.previewCard}
          >
            {assets.map((asset, idx) => (
              <Image
                key={`${asset.uri}-${idx}`}
                source={{ uri: asset.uri }}
                style={styles.multiPreviewImage}
                contentFit="cover"
              />
            ))}
          </ScrollView>
        ) : assets[0] ? (
          <View
            style={[
              styles.previewCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Image
              source={{ uri: assets[0].uri }}
              style={styles.previewImage}
              contentFit="cover"
              transition={150}
            />
          </View>
        ) : null}

        {/* Field 1: Category */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            Category
          </Text>
          <Controller
            control={control}
            name="categoryId"
            render={({ field: { value, onChange } }) => (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}
                keyboardShouldPersistTaps="handled"
              >
                {categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.name}
                    selected={value === cat.id}
                    leftIcon={
                      <Ionicons
                        name={cat.icon}
                        size={15}
                        color={
                          value === cat.id
                            ? colors.onAccent
                            : colors.textSecondary
                        }
                      />
                    }
                    onPress={() => {
                      haptics.selection();
                      onChange(value === cat.id ? null : cat.id);
                    }}
                  />
                ))}
                <Chip
                  label="New category"
                  onPress={() => setNewCatSheetOpen(true)}
                  leftIcon={
                    <Ionicons
                      name="add"
                      size={16}
                      color={colors.textPrimary}
                    />
                  }
                />
              </ScrollView>
            )}
          />
        </View>

        {/* Field 2: Description with 200 char counter */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
              Description
            </Text>
            <Text style={[styles.counter, { color: colors.textSecondary }]}>
              {watchedValues.description.length}/{MAX_DESCRIPTION_LENGTH}
            </Text>
          </View>
          <Controller
            control={control}
            name="description"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                value={value}
                onChangeText={(text) =>
                  onChange(text.slice(0, MAX_DESCRIPTION_LENGTH))
                }
                onBlur={onBlur}
                multiline
                maxLength={MAX_DESCRIPTION_LENGTH}
                placeholder="What makes this photo easy to find later?"
                placeholderTextColor={colors.textDisabled}
                textAlignVertical="top"
                accessibilityLabel="Photo description"
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            )}
          />
        </View>

        {/* Field 3: Tags */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            Tags
          </Text>
          <Controller
            control={control}
            name="tags"
            render={({ field: { value, onChange } }) => (
              <TagInput
                tags={value}
                onChangeTags={onChange}
                suggestions={allTags}
              />
            )}
          />
        </View>
      </ScrollView>

      {/* Sticky Bottom Thumb Zone Actions (Fitts's Law) */}
      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <Button
          label={editingPhoto ? 'Save Changes' : 'Save'}
          onPress={handleSubmit(onSubmit)}
          loading={isSaving}
          variant="primary"
          fullWidth
        />
        {!editingPhoto ? (
          <Button
            label="Skip for now"
            onPress={handleSkipForNow}
            variant="ghost"
            fullWidth
            style={styles.skipBtn}
          />
        ) : null}
      </View>

      {/* Peak-End Rule: satisfying checkmark morph overlay */}
      {showSavedPeak ? (
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(motion.fast)}
          style={styles.peakOverlay}
          pointerEvents="none"
        >
          <Animated.View
            entering={reduceMotion ? undefined : ZoomIn.springify()}
            style={[styles.peakBadge, { backgroundColor: colors.accent }]}
          >
            <Ionicons name="checkmark" size={34} color={colors.onAccent} />
          </Animated.View>
        </Animated.View>
      ) : null}

      {/* New Category Sheet */}
      <BottomSheet
        visible={newCatSheetOpen}
        onClose={() => setNewCatSheetOpen(false)}
        title="New Category"
      >
        <TextInput
          value={newCategoryName}
          onChangeText={(text) => {
            setNewCategoryName(text);
            if (!iconManuallyChosen) {
              setNewCategoryIcon(inferCategoryIcon(text));
            }
          }}
          autoFocus
          placeholder="Category name (e.g. Recipes, Tax)"
          placeholderTextColor={colors.textDisabled}
          onSubmitEditing={handleCreateCategory}
          accessibilityLabel="New category name"
          style={[
            styles.modalInput,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
        <CategoryIconPicker
          selectedIcon={newCategoryIcon}
          onSelect={(icon) => {
            haptics.selection();
            setIconManuallyChosen(true);
            setNewCategoryIcon(icon);
          }}
        />
        <Button
          label="Create Category"
          onPress={handleCreateCategory}
          disabled={!newCategoryName.trim()}
          fullWidth
          style={styles.modalCreateBtn}
        />
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: HIT_TARGET_MIN,
    height: HIT_TARGET_MIN,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  topSpacer: {
    width: HIT_TARGET_MIN,
    alignItems: 'flex-end',
  },
  countBadge: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  previewCard: {
    height: 248,
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  multiPreviewImage: {
    width: 320,
    height: 248,
    marginRight: spacing.xs,
    borderRadius: radius.card,
  },
  fieldGroup: {
    marginBottom: spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  counter: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  chipScroll: {
    gap: spacing.xs,
    paddingRight: spacing.md,
  },
  textArea: {
    minHeight: 104,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing.md,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: typography.body.fontWeight,
  },
  stickyFooter: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  skipBtn: {
    marginTop: spacing.xs,
  },
  peakOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 10, 10, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 60,
  },
  peakBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInput: {
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: typography.body.fontWeight,
  },
  modalCreateBtn: {
    marginTop: spacing.md,
  },
});
