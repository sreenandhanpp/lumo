import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BottomSheet,
  Button,
  CategoryIconPicker,
  Chip,
  ConfirmDialog,
  EmptyState,
} from '../components';
import {
  DEFAULT_CATEGORY_ICON,
  inferCategoryIcon,
  type CategoryIconName,
} from '../data/categoryIcons';
import { useLumoStore } from '../data/store';
import type { Category } from '../data/types';
import { useHaptics } from '../hooks';
import type { MainTabParamList } from '../navigation/types';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

/**
 * CategoriesScreen
 * - 2-column grid of category cards with cover photo and item count.
 * - Create, rename, and delete (with photo reassignment prompt).
 */
export function CategoriesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList, 'CategoriesTab'>>();
  const haptics = useHaptics();

  const categories = useLumoStore((s) => s.categories);
  const photos = useLumoStore((s) => s.photos);
  const createCategory = useLumoStore((s) => s.createCategory);
  const updateCategory = useLumoStore((s) => s.updateCategory);
  const deleteCategory = useLumoStore((s) => s.deleteCategory);
  const setSelectedCategory = useLumoStore((s) => s.setSelectedCategory);
  const setTabBarVisible = useLumoStore((s) => s.setTabBarVisible);
  const showSnackbar = useLumoStore((s) => s.showSnackbar);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState<CategoryIconName>(DEFAULT_CATEGORY_ICON);
  const [createIconManual, setCreateIconManual] = useState(false);

  const [menuCategory, setMenuCategory] = useState<Category | null>(null);
  const [renameTarget, setRenameTarget] = useState<Category | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [editIcon, setEditIcon] = useState<CategoryIconName>(DEFAULT_CATEGORY_ICON);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignId, setReassignId] = useState<string | null>(null);
  const [deleteCategoryPhotos, setDeleteCategoryPhotos] = useState(false);

  const lastScrollY = useRef(0);

  const photoById = useMemo(
    () => new Map(photos.map((p) => [p.id, p])),
    [photos]
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of photos) {
      if (p.categoryId) {
        map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
      }
    }
    return map;
  }, [photos]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const dy = y - lastScrollY.current;
    if (y <= 24) setTabBarVisible(true);
    else if (dy > 10) setTabBarVisible(false);
    else if (dy < -6) setTabBarVisible(true);
    lastScrollY.current = y;
  };

  const handleCreate = async () => {
    const clean = newName.trim();
    if (!clean) return;
    await createCategory(clean, newIcon);
    setNewName('');
    setNewIcon(DEFAULT_CATEGORY_ICON);
    setCreateIconManual(false);
    setCreateOpen(false);
    haptics.success();
    showSnackbar({ message: `Category "${clean}" created` });
  };

  const handleOpenRename = (cat: Category) => {
    setMenuCategory(null);
    setRenameTarget(cat);
    setRenameInput(cat.name);
    setEditIcon(cat.icon);
  };

  const handleRenameSubmit = async () => {
    if (!renameTarget || !renameInput.trim()) return;
    await updateCategory(renameTarget.id, {
      name: renameInput.trim(),
      icon: editIcon,
    });
    setRenameTarget(null);
    haptics.success();
    showSnackbar({ message: 'Category updated' });
  };

  const handleOpenDelete = (cat: Category) => {
    setMenuCategory(null);
    setReassignId(null);
    setDeleteCategoryPhotos(false);
    setDeleteTarget(cat);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetName = deleteTarget.name;
    const targetCount = counts.get(deleteTarget.id) ?? 0;
    await deleteCategory(deleteTarget.id, reassignId, deleteCategoryPhotos);
    setDeleteTarget(null);
    haptics.warning();
    showSnackbar({
      message:
        deleteCategoryPhotos && targetCount > 0
          ? `Deleted "${targetName}" and ${targetCount} ${targetCount === 1 ? 'photo' : 'photos'
          }`
          : `Deleted "${targetName}"`,
    });
  };

  const otherCategories = useMemo(
    () => categories.filter((c) => c.id !== deleteTarget?.id),
    [categories, deleteTarget]
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, spacing.md) + spacing.xs },
        ]}
      >
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Categories
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {categories.length}{' '}
            {categories.length === 1 ? 'collection' : 'collections'}
          </Text>
        </View>

        <Pressable
          onPress={() => setCreateOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Create new category"
          style={({ pressed }) => [
            styles.newButton,
            {
              backgroundColor: colors.accent,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="add" size={20} color={colors.onAccent} />
          <Text style={[styles.newBtnLabel, { color: colors.onAccent }]}>
            New
          </Text>
        </Pressable>
      </View>

      {categories.length === 0 ? (
        <EmptyState
          icon="grid-outline"
          title="No categories yet"
          description="Group your offline photos into focused collections like Receipts, Travel, or Ideas."
          ctaLabel="Create category"
          onCtaPress={() => setCreateOpen(true)}
        />
      ) : (
        <FlashList
          data={categories}
          numColumns={2}
          keyExtractor={(item) => item.id}
          extraData={photos}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.gridContent,
            { paddingBottom: Math.max(insets.bottom, spacing.md) + 104 },
          ]}
          renderItem={({ item }) => {
            const count = counts.get(item.id) ?? 0;
            const cover =
              (item.coverPhotoId ? photoById.get(item.coverPhotoId) : undefined) ??
              photos.find((p) => p.categoryId === item.id);

            return (
              <View style={styles.cell}>
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    setSelectedCategory(item.id);
                    navigation.navigate('LibraryTab');
                  }}
                  onLongPress={() => {
                    haptics.light();
                    setMenuCategory(item);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${count} photos`}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  {cover ? (
                    <Image
                      source={{ uri: cover.uri }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                      transition={150}
                    />
                  ) : (
                    <View
                      style={[
                        styles.emptyCover,
                        { backgroundColor: colors.surfaceRaised },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={36}
                        color={colors.textSecondary}
                      />
                    </View>
                  )}

                  <LinearGradient
                    colors={['rgba(10,10,10,0.1)', 'rgba(10,10,10,0.88)']}
                    locations={[0.25, 1]}
                    style={StyleSheet.absoluteFill}
                  />

                  <View style={styles.cardTopRow}>
                    <View style={styles.cardIconBadge}>
                      <Ionicons name={item.icon} size={16} color="#FFFFFF" />
                    </View>
                    <Pressable
                      onPress={() => {
                        haptics.light();
                        setMenuCategory(item);
                      }}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Options for ${item.name}`}
                      style={styles.menuBtn}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={18}
                        color="#FFFFFF"
                      />
                    </Pressable>
                  </View>

                  <View style={styles.cardBottom}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.cardCount}>
                      {count} {count === 1 ? 'photo' : 'photos'}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
      )}

      {/* Create Category Sheet */}
      <BottomSheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Category"
      >
        <TextInput
          value={newName}
          onChangeText={(text) => {
            setNewName(text);
            if (!createIconManual) {
              setNewIcon(inferCategoryIcon(text));
            }
          }}
          autoFocus
          placeholder="Category name"
          placeholderTextColor={colors.textDisabled}
          onSubmitEditing={handleCreate}
          accessibilityLabel="Category name"
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
        <CategoryIconPicker
          selectedIcon={newIcon}
          onSelect={(icon) => {
            haptics.selection();
            setCreateIconManual(true);
            setNewIcon(icon);
          }}
        />
        <Button
          label="Create"
          onPress={handleCreate}
          disabled={!newName.trim()}
          fullWidth
          style={styles.sheetBtn}
        />
      </BottomSheet>

      {/* Category Action Menu */}
      <BottomSheet
        visible={menuCategory !== null}
        onClose={() => setMenuCategory(null)}
        title={menuCategory?.name ?? ''}
      >
        <View style={styles.menuActions}>
          <Button
            label="Edit name & icon"
            variant="secondary"
            fullWidth
            onPress={() => menuCategory && handleOpenRename(menuCategory)}
          />
          <Button
            label="Delete category"
            variant="destructive"
            fullWidth
            onPress={() => menuCategory && handleOpenDelete(menuCategory)}
          />
        </View>
      </BottomSheet>

      {/* Edit Category Sheet */}
      <BottomSheet
        visible={renameTarget !== null}
        onClose={() => setRenameTarget(null)}
        title="Edit Category"
      >
        <TextInput
          value={renameInput}
          onChangeText={setRenameInput}
          autoFocus
          placeholder="Category name"
          placeholderTextColor={colors.textDisabled}
          onSubmitEditing={handleRenameSubmit}
          accessibilityLabel="Updated category name"
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
        <CategoryIconPicker
          selectedIcon={editIcon}
          onSelect={(icon) => {
            haptics.selection();
            setEditIcon(icon);
          }}
        />
        <Button
          label="Save Changes"
          onPress={handleRenameSubmit}
          disabled={!renameInput.trim()}
          fullWidth
          style={styles.sheetBtn}
        />
      </BottomSheet>

      {/* Delete + Reassign or Delete Photos Dialog */}
      <ConfirmDialog
        visible={deleteTarget !== null}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        message={
          deleteTarget && (counts.get(deleteTarget.id) ?? 0) > 0
            ? 'Choose what to do with the photos in this category:'
            : 'This category is currently empty.'
        }
        confirmLabel={
          deleteCategoryPhotos ? 'Delete Category & Photos' : 'Delete Category'
        }
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      >
            { deleteTarget && (counts.get(deleteTarget.id) ?? 0) > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.reassignRow}
              >
                <Chip
                  label="Keep as Uncategorized"
                  selected={!deleteCategoryPhotos && reassignId === null}
                  onPress={() => {
                    setDeleteCategoryPhotos(false);
                    setReassignId(null);
                  }}
                />
            {
              otherCategories.map((cat) => (
                <Chip
                  key={cat.id}
                  label={`Move to ${cat.name}`}
                  selected={!deleteCategoryPhotos && reassignId === cat.id}
                  onPress={() => {
                    setDeleteCategoryPhotos(false);
                    setReassignId(cat.id);
                  }}
                />
              ))
            }
            < Chip
              label = "Delete photos too"
              selected = { deleteCategoryPhotos }
              onPress = {() => {
            setDeleteCategoryPhotos(true);
          setReassignId(null);
              }}
            />
        </ScrollView>
        ) : null}
      </ConfirmDialog>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  subtitle: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
    marginTop: 2,
  },
  newButton: {
    minHeight: HIT_TARGET_MIN - 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newBtnLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  gridContent: {
    paddingHorizontal: spacing.md - 4,
  },
  cell: {
    padding: 4,
  },
  card: {
    height: 178,
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
  },
  emptyCover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xs,
  },
  cardIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(10, 10, 10, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(10, 10, 10, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBottom: {
    padding: spacing.md,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  cardCount: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
    marginTop: 2,
  },
  input: {
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: typography.body.fontSize,
    fontWeight: '400',
  },
  sheetBtn: {
    marginTop: spacing.md,
  },
  menuActions: {
    gap: spacing.sm,
  },
  reassignRow: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
});
