import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
  useRoute,
  type CompositeNavigationProp,
  type RouteProp,
} from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { Chip, EmptyState, SearchBar } from '../components';
import { useLumoStore } from '../data/store';
import type { DateRangePreset, PhotoSearchResult } from '../data/types';
import { useDebouncedValue, useHaptics } from '../hooks';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type SearchNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'SearchTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type ActiveFilterSection = 'category' | 'tags' | 'date' | null;

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'all', label: 'Any time' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

function HighlightedText({
  text,
  tokens,
  baseColor,
  highlightColor,
}: {
  text: string;
  tokens: string[];
  baseColor: string;
  highlightColor: string;
}) {
  if (!text) return null;
  if (tokens.length === 0) {
    return (
      <Text style={[styles.resultDesc, { color: baseColor }]} numberOfLines={2}>
        {text}
      </Text>
    );
  }

  const escaped = tokens
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) {
    return (
      <Text style={[styles.resultDesc, { color: baseColor }]} numberOfLines={2}>
        {text}
      </Text>
    );
  }

  const regex = new RegExp(`(${escaped.join('|')})`, 'ig');
  const parts = text.split(regex);

  return (
    <Text style={[styles.resultDesc, { color: baseColor }]} numberOfLines={2}>
      {parts.map((part, idx) => {
        const isMatch = tokens.some(
          (t) => t && part.toLowerCase() === t.toLowerCase()
        );
        return (
          <Text
            key={`${idx}-${part}`}
            style={
              isMatch
                ? { color: highlightColor, fontWeight: '600' }
                : undefined
            }
          >
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

/**
 * SearchScreen
 * - Autofocused input with 150ms debounced instant results (Doherty Threshold).
 * - Progressive disclosure filter chips: Category, Tags, Date range (Hick's Law).
 * - Searches across description, tags, and category with matched-text highlighting.
 */
export function SearchScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<SearchNavProp>();
  const route = useRoute<RouteProp<MainTabParamList, 'SearchTab'>>();
  const haptics = useHaptics();

  const categories = useLumoStore((s) => s.categories);
  const allTags = useLumoStore((s) => s.allTags);
  const photos = useLumoStore((s) => s.photos);
  const recentSearches = useLumoStore((s) => s.recentSearches);
  const addRecentSearch = useLumoStore((s) => s.addRecentSearch);
  const clearRecentSearches = useLumoStore((s) => s.clearRecentSearches);
  const searchPhotos = useLumoStore((s) => s.searchPhotos);
  const setTabBarVisible = useLumoStore((s) => s.setTabBarVisible);

  const [queryText, setQueryText] = useState('');
  const debouncedText = useDebouncedValue(queryText, 150);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    route.params?.initialCategoryId ?? null
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(
    route.params?.initialTag ? [route.params.initialTag] : []
  );
  const [dateRange, setDateRange] = useState<DateRangePreset>('all');
  const [expandedFilter, setExpandedFilter] =
    useState<ActiveFilterSection>(null);
  const [results, setResults] = useState<PhotoSearchResult[]>([]);

  const lastScrollY = useRef(0);

  // Sync incoming navigation params (e.g. tapping a category or tag elsewhere)
  useEffect(() => {
    if (route.params?.initialCategoryId !== undefined) {
      setSelectedCategoryId(route.params.initialCategoryId);
    }
    if (route.params?.initialTag) {
      setSelectedTags([route.params.initialTag]);
    }
  }, [route.params?.initialCategoryId, route.params?.initialTag]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const hasActiveCriteria =
    debouncedText.trim().length > 0 ||
    selectedCategoryId !== null ||
    selectedTags.length > 0 ||
    dateRange !== 'all';

  useEffect(() => {
    let active = true;
    searchPhotos({
      text: debouncedText,
      categoryId: selectedCategoryId,
      tags: selectedTags,
      dateRange,
    }).then((found) => {
      if (active) setResults(found);
    });
    return () => {
      active = false;
    };
  }, [
    debouncedText,
    selectedCategoryId,
    selectedTags,
    dateRange,
    photos,
    searchPhotos,
  ]);

  const tokens = useMemo(
    () =>
      debouncedText
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [debouncedText]
  );

  const toggleFilterSection = (section: ActiveFilterSection) => {
    haptics.selection();
    setExpandedFilter((prev) => (prev === section ? null : section));
  };

  const toggleTagFilter = (tag: string) => {
    haptics.selection();
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const resetAllFilters = () => {
    setQueryText('');
    setSelectedCategoryId(null);
    setSelectedTags([]);
    setDateRange('all');
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const dy = y - lastScrollY.current;
    if (y <= 24) setTabBarVisible(true);
    else if (dy > 10) setTabBarVisible(false);
    else if (dy < -6) setTabBarVisible(true);
    lastScrollY.current = y;
  };

  const livePhotoIds = useMemo(
    () => new Set(photos.map((p) => p.id)),
    [photos]
  );

  const visibleResults = useMemo(
    () => results.filter((r) => livePhotoIds.has(r.photo.id)),
    [results, livePhotoIds]
  );

  const activeCategoryName = selectedCategoryId
    ? categoryMap.get(selectedCategoryId)?.name
    : null;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Search Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, spacing.md) + spacing.xs },
        ]}
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>Search</Text>
        <SearchBar
          value={queryText}
          onChangeText={setQueryText}
          autoFocus
          onSubmitEditing={() => {
            if (queryText.trim()) addRecentSearch(queryText);
          }}
        />

        {/* Progressive disclosure filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBar}
          keyboardShouldPersistTaps="handled"
        >
          <Chip
            label={activeCategoryName ? `Category: ${activeCategoryName}` : 'Category'}
            selected={selectedCategoryId !== null || expandedFilter === 'category'}
            onPress={() => toggleFilterSection('category')}
          />
          <Chip
            label={
              selectedTags.length > 0
                ? `Tags (${selectedTags.length})`
                : 'Tags'
            }
            selected={selectedTags.length > 0 || expandedFilter === 'tags'}
            onPress={() => toggleFilterSection('tags')}
          />
          <Chip
            label={
              dateRange === 'all'
                ? 'Date range'
                : DATE_PRESETS.find((d) => d.value === dateRange)?.label ??
                'Date range'
            }
            selected={dateRange !== 'all' || expandedFilter === 'date'}
            onPress={() => toggleFilterSection('date')}
          />
          {hasActiveCriteria ? (
            <Chip label="Reset" onPress={resetAllFilters} />
          ) : null}
        </ScrollView>

        {/* Expanded filter drawer */}
        {expandedFilter === 'category' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subFilterRow}
            keyboardShouldPersistTaps="handled"
          >
            <Chip
              label="All"
              compact
              selected={selectedCategoryId === null}
              onPress={() => setSelectedCategoryId(null)}
            />
            {categories.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.name}
                compact
                selected={selectedCategoryId === cat.id}
                leftIcon={
                  <Ionicons
                    name={cat.icon}
                    size={13}
                    color={
                      selectedCategoryId === cat.id
                        ? colors.onAccent
                        : colors.textSecondary
                    }
                  />
                }
                onPress={() =>
                  setSelectedCategoryId(
                    selectedCategoryId === cat.id ? null : cat.id
                  )
                }
              />
            ))}
          </ScrollView>
        ) : null}

        {expandedFilter === 'tags' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subFilterRow}
            keyboardShouldPersistTaps="handled"
          >
            {allTags.slice(0, 14).map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}`}
                compact
                selected={selectedTags.includes(tag)}
                onPress={() => toggleTagFilter(tag)}
              />
            ))}
          </ScrollView>
        ) : null}

        {expandedFilter === 'date' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subFilterRow}
            keyboardShouldPersistTaps="handled"
          >
            {DATE_PRESETS.map((preset) => (
              <Chip
                key={preset.value}
                label={preset.label}
                compact
                selected={dateRange === preset.value}
                onPress={() => setDateRange(preset.value)}
              />
            ))}
          </ScrollView>
        ) : null}
      </View>

      {/* Recent Searches when idle */}
      {!hasActiveCriteria && recentSearches.length > 0 ? (
        <View style={styles.recentBlock}>
          <View style={styles.recentHeader}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              Recent searches
            </Text>
            <Pressable
              onPress={clearRecentSearches}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear recent searches"
            >
              <Text style={[styles.clearText, { color: colors.accentText }]}>
                Clear
              </Text>
            </Pressable>
          </View>
          <View style={styles.recentChips}>
            {recentSearches.map((term) => (
              <Chip
                key={term}
                label={term}
                leftIcon={
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={colors.textSecondary}
                  />
                }
                onPress={() => setQueryText(term)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {/* Result Count */}
      <View style={styles.countBar}>
        <Text style={[styles.countText, { color: colors.textSecondary }]}>
          {visibleResults.length}{' '}
          {visibleResults.length === 1 ? 'result' : 'results'}
        </Text>
      </View>

        {
          visibleResults.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState
                icon="search-outline"
                title="No matching photos"
                description="Try a broader keyword, tag, or clear active filters."
                ctaLabel={hasActiveCriteria ? 'Clear filters' : undefined}
                onCtaPress={hasActiveCriteria ? resetAllFilters : undefined}
              />
              {allTags.length > 0 ? (
                <View style={styles.suggestBox}>
                  <Text
                    style={[styles.suggestTitle, { color: colors.textSecondary }]}
                  >
                    Try searching one of your tags
                  </Text>
                  <View style={styles.suggestChips}>
                    {allTags.slice(0, 6).map((tag) => (
                      <Chip
                        key={tag}
                        label={`#${tag}`}
                        compact
                        onPress={() => setQueryText(tag)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          ) : (
            <FlashList
              data={visibleResults}
              keyExtractor={(item) => item.photo.id}
              extraData={{ livePhotoIds, categoryMap }}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.resultsList,
                { paddingBottom: Math.max(insets.bottom, spacing.md) + 104 },
              ]}
              renderItem={({ item }) => {
                const catName = item.photo.categoryId
                  ? categoryMap.get(item.photo.categoryId)?.name
                  : undefined;

                return (
                  <Pressable
                    onPress={() => {
                      if (queryText.trim()) addRecentSearch(queryText);
                      navigation.navigate('PhotoDetail', {
                        photoId: item.photo.id,
                        photoIds: visibleResults.map((r) => r.photo.id),
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${catName ?? 'Photo'}: ${item.photo.description || 'No description'
                      }`}
                    style={({ pressed }) => [
                      styles.resultCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: pressed ? 0.86 : 1,
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: item.photo.uri }}
                      style={styles.thumb}
                      contentFit="cover"
                      transition={120}
                    />
                    <View style={styles.resultBody}>
                      <View style={styles.resultMetaRow}>
                        {catName ? (
                          <HighlightedText
                            text={catName}
                            tokens={tokens}
                            baseColor={colors.accentText}
                            highlightColor={colors.textPrimary}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.uncatText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            Uncategorized
                          </Text>
                        )}
                        <Text
                          style={[
                            styles.resultDate,
                            { color: colors.textDisabled },
                          ]}
                        >
                          {new Date(item.photo.createdAt).toLocaleDateString()}
                        </Text>
                      </View>

                      <HighlightedText
                        text={item.photo.description || 'No description'}
                        tokens={tokens}
                        baseColor={colors.textPrimary}
                        highlightColor={colors.accentText}
                      />

                      {item.photo.tags.length > 0 ? (
                        <View style={styles.resultTags}>
                          {item.photo.tags.slice(0, 4).map((tag) => {
                            const matched = tokens.some((t) => tag.includes(t));
                            return (
                              <Text
                                key={tag}
                                style={[
                                  styles.resultTagText,
                                  {
                                    color: matched
                                      ? colors.accentText
                                      : colors.textSecondary,
                                  },
                                ]}
                              >
                                #{tag}
                              </Text>
                            );
                          })}
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              }}
            />
          )
        }
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
  },
  title: {
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
    marginBottom: spacing.sm,
  },
  filterBar: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  subFilterRow: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  recentBlock: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  sectionLabel: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  clearText: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  countBar: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  countText: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  resultsList: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  resultCard: {
    minHeight: 96,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  thumb: {
    width: 78,
    height: 78,
    borderRadius: radius.input,
  },
  resultBody: {
    flex: 1,
    gap: 4,
  },
  resultMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  uncatText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '500',
  },
  resultDate: {
    fontSize: 12,
    fontWeight: '400',
  },
  resultDesc: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '400',
  },
  resultTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
  resultTagText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  emptyWrap: {
    flex: 1,
  },
  suggestBox: {
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  suggestTitle: {
    fontSize: typography.caption.fontSize,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  suggestChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
