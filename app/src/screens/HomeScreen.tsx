import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FlashList } from '@shopify/flash-list';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CategoryCircle,
  ConfirmDialog,
  EmptyState,
  HomeSkeleton,
  LumoLogo,
  PhotoCard,
} from '../components';
import { useLumoStore } from '../data/store';
import type { PhotoItem } from '../data/types';
import { useHaptics } from '../hooks';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { HIT_TARGET_MIN, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'LibraryTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Home / Library Screen
 * - Stories-style horizontal category circles with accent ring on active item.
 * - "Recent" large hero cards above a 2-column masonry FlashList grid.
 * - Long-press multi-select (Jakob's Law), pull-to-refresh, skeleton loading,
 *   and scroll-direction-aware floating tab bar visibility.
 */
export function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<HomeNavProp>();
  const haptics = useHaptics();

  const photos = useLumoStore((s) => s.photos);
  const categories = useLumoStore((s) => s.categories);
  const selectedCategoryId = useLumoStore((s) => s.selectedCategoryId);
  const setSelectedCategory = useLumoStore((s) => s.setSelectedCategory);
  const isLoading = useLumoStore((s) => s.isLoading);
  const isRefreshing = useLumoStore((s) => s.isRefreshing);
  const refresh = useLumoStore((s) => s.refresh);
  const setAddSheetOpen = useLumoStore((s) => s.setAddSheetOpen);
  const setTabBarVisible = useLumoStore((s) => s.setTabBarVisible);
  const deletePhotosWithUndo = useLumoStore((s) => s.deletePhotosWithUndo);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const lastScrollY = useRef(0);

  const photoById = useMemo(
    () => new Map(photos.map((p) => [p.id, p])),
    [photos]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of photos) {
      if (p.categoryId) {
        counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    if (!selectedCategoryId) return photos;
    return photos.filter((p) => p.categoryId === selectedCategoryId);
  }, [photos, selectedCategoryId]);

  const recentHeroPhotos = useMemo(
    () => filteredPhotos.slice(0, 4),
    [filteredPhotos]
  );

  const masonryPhotos = useMemo(() => {
    // Show all filtered items in masonry when <= 4 so grid stays populated;
    // otherwise show remaining items below Recent hero cards
    return filteredPhotos.length > 4 ? filteredPhotos.slice(4) : filteredPhotos;
  }, [filteredPhotos]);

  const isMultiSelect = selectedIds.size > 0;

  const toggleSelect = useCallback(
    (id: string) => {
      haptics.selection();
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [haptics]
  );

  const handlePhotoPress = useCallback(
    (photo: PhotoItem) => {
      if (isMultiSelect) {
        toggleSelect(photo.id);
        return;
      }
      navigation.navigate('PhotoDetail', {
        photoId: photo.id,
        photoIds: filteredPhotos.map((p) => p.id),
      });
    },
    [isMultiSelect, toggleSelect, navigation, filteredPhotos]
  );

  const handleBatchDelete = async () => {
    const ids = Array.from(selectedIds);
    setConfirmBatchDelete(false);
    setSelectedIds(new Set());
    haptics.warning();
    await deletePhotosWithUndo(ids);
  };

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const dy = y - lastScrollY.current;
      if (y <= 24) {
        setTabBarVisible(true);
      } else if (dy > 10) {
        setTabBarVisible(false);
      } else if (dy < -6) {
        setTabBarVisible(true);
      }
      lastScrollY.current = y;
    },
    [setTabBarVisible]
  );

  const renderCategoryCircles = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.circlesRow}
    >
      <CategoryCircle
        label="All"
        isAllItem
        count={photos.length}
        selected={selectedCategoryId === null}
        onPress={() => {
          haptics.selection();
          setSelectedCategory(null);
        }}
      />
      {categories.map((cat) => {
        const cover =
          (cat.coverPhotoId ? photoById.get(cat.coverPhotoId) : undefined) ??
          photos.find((p) => p.categoryId === cat.id);
        return (
          <CategoryCircle
            key={cat.id}
            label={cat.name}
            icon={cat.icon}
            imageUri={cover?.uri ?? null}
            count={categoryCounts.get(cat.id) ?? 0}
            selected={selectedCategoryId === cat.id}
            onPress={() => {
              haptics.selection();
              setSelectedCategory(
                selectedCategoryId === cat.id ? null : cat.id
              );
            }}
          />
        );
      })}
    </ScrollView>
  );

  const renderListHeader = () => {
    const activeCatName = selectedCategoryId
      ? categoryMap.get(selectedCategoryId)?.name ?? 'Library'
      : 'All Photos';

    return (
      <View>
        {renderCategoryCircles()}

        {recentHeroPhotos.length > 0 ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Text
                style={[styles.sectionTitle, { color: colors.textPrimary }]}
              >
                Recent
              </Text>
              <Text
                style={[styles.sectionCount, { color: colors.textSecondary }]}
              >
                {filteredPhotos.length}{' '}
                {filteredPhotos.length === 1 ? 'item' : 'items'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.heroRow}
              decelerationRate="fast"
            >
              {recentHeroPhotos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  variant="hero"
                  categoryName={
                    photo.categoryId
                      ? categoryMap.get(photo.categoryId)?.name
                      : undefined
                  }
                  selected={selectedIds.has(photo.id)}
                  onPress={() => handlePhotoPress(photo)}
                  onLongPress={() => toggleSelect(photo.id)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {masonryPhotos.length > 0 ? (
          <View style={[styles.sectionHeader, styles.gridHeading]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {activeCatName}
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, spacing.md) + spacing.xs,
          },
        ]}
      >
        {isMultiSelect ? (
          <View style={styles.selectionHeader}>
            <Pressable
              onPress={() => setSelectedIds(new Set())}
              accessibilityRole="button"
              accessibilityLabel="Cancel selection"
              style={styles.iconBtn}
            >
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </Pressable>
            <Text style={[styles.greeting, { color: colors.textPrimary }]}>
              {selectedIds.size} selected
            </Text>
            <Pressable
              onPress={() => setConfirmBatchDelete(true)}
              accessibilityRole="button"
              accessibilityLabel="Delete selected photos"
              style={styles.iconBtn}
            >
              <Ionicons
                name="trash-outline"
                size={21}
                color={colors.accentText}
              />
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.headerBrandRow}>
              <LumoLogo size={28} />
              <View style={styles.headerTextCol}>
                <Text style={[styles.subGreeting, { color: colors.textSecondary }]}>
                  {getTimeGreeting()}
                </Text>
                <Text style={[styles.greeting, { color: colors.textPrimary }]}>
                  Lumo Library
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => navigation.navigate('SearchTab')}
                accessibilityRole="button"
                accessibilityLabel="Search library"
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="search-outline"
                  size={20}
                  color={colors.textPrimary}
                />
              </Pressable>

              <Pressable
                onPress={() =>
                  navigation.navigate('ProfileTab', {
                    initialSegment: 'settings',
                  })
                }
                accessibilityRole="button"
                accessibilityLabel="Open settings"
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="settings-outline"
                  size={20}
                  color={colors.textPrimary}
                />
              </Pressable>
            </View>
          </>
        )}
      </View>

      {isLoading ? (
        <HomeSkeleton />
      ) : filteredPhotos.length === 0 ? (
        <View style={styles.emptyWrap}>
          {categories.length > 0 ? renderCategoryCircles() : null}
          <EmptyState
            icon="images-outline"
            title={
              selectedCategoryId
                ? 'No photos in this category'
                : 'Your vault is empty'
            }
            description={
              selectedCategoryId
                ? 'Capture or tag a photo into this category so you can find it offline anytime.'
                : 'Capture a photo or choose from your gallery. Everything stays private on your device.'
            }
            ctaLabel="Add your first photo"
            onCtaPress={() => setAddSheetOpen(true)}
          />
        </View>
      ) : (
        <FlashList
          data={masonryPhotos}
          numColumns={2}
          masonry
          optimizeItemArrangement
          keyExtractor={(item) => item.id}
          extraData={{ selectedIds, categoryMap }}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, spacing.md) + 104 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
              progressBackgroundColor={colors.surface}
            />
          }
          ListHeaderComponent={renderListHeader}
          renderItem={({ item }) => (
            <View style={styles.masonryCell}>
              <PhotoCard
                photo={item}
                variant="grid"
                categoryName={
                  item.categoryId
                    ? categoryMap.get(item.categoryId)?.name
                    : undefined
                }
                selected={selectedIds.has(item.id)}
                onPress={() => handlePhotoPress(item)}
                onLongPress={() => toggleSelect(item.id)}
              />
            </View>
          )}
        />
      )}

      <ConfirmDialog
        visible={confirmBatchDelete}
        title={`Delete ${selectedIds.size} ${selectedIds.size === 1 ? 'photo' : 'photos'
          }?`}
        message="You can undo right away from the snackbar, or let them remove permanently from Lumo."
        confirmLabel="Delete"
        destructive
        onConfirm={handleBatchDelete}
        onCancel={() => setConfirmBatchDelete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBrandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerTextCol: {
    flex: 1,
  },
  subGreeting: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  greeting: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  selectionHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: HIT_TARGET_MIN,
    height: HIT_TARGET_MIN,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circlesRow: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  sectionBlock: {
    marginTop: spacing.xs,
  },
  sectionHeader: {
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  sectionCount: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  heroRow: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  gridHeading: {
    marginTop: spacing.lg,
  },
  listContent: {
    paddingTop: spacing.xs,
  },
  masonryCell: {
    paddingHorizontal: spacing.xs / 2 + 2,
    paddingBottom: spacing.sm,
  },
  emptyWrap: {
    flex: 1,
  },
});
