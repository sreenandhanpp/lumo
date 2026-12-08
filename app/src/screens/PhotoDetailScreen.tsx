import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, ConfirmDialog } from '../components';
import { useLumoStore } from '../data/store';
import type { PhotoItem } from '../data/types';
import { useHaptics } from '../hooks';
import type { RootStackParamList } from '../navigation/types';
import { HIT_TARGET_MIN, motion, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function formatDate(epochMs: number): string {
  return new Date(epochMs).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface ZoomablePhotoSlideProps {
  photo: PhotoItem;
  onZoomChange: (zoomed: boolean) => void;
  onSingleTap: () => void;
}

function ZoomablePhotoSlide({
  photo,
  onZoomChange,
  onSingleTap,
}: ZoomablePhotoSlideProps) {
  const { reduceMotion } = useTheme();
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const resetZoom = () => {
    'worklet';
    scale.value = reduceMotion ? 1 : withTiming(1, { duration: motion.fast });
    savedScale.value = 1;
    translateX.value = reduceMotion
      ? 0
      : withTiming(0, { duration: motion.fast });
    translateY.value = reduceMotion
      ? 0
      : withTiming(0, { duration: motion.fast });
    savedX.value = 0;
    savedY.value = 0;
    runOnJS(onZoomChange)(false);
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.min(4, Math.max(1, savedScale.value * e.scale));
      scale.value = next;
    })
    .onEnd(() => {
      if (scale.value <= 1.05) {
        resetZoom();
      } else {
        savedScale.value = scale.value;
        runOnJS(onZoomChange)(true);
      }
    });

  const panGesture = Gesture.Pan()
    .manualActivation(true)
    .onTouchesMove((_e, stateManager) => {
      if (savedScale.value > 1.05) {
        stateManager.activate();
      } else {
        stateManager.fail();
      }
    })
    .onUpdate((e) => {
      translateX.value = savedX.value + e.translationX;
      translateY.value = savedY.value + e.translationY;
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.05) {
        resetZoom();
      } else {
        scale.value = reduceMotion
          ? 2.2
          : withTiming(2.2, { duration: motion.normal });
        savedScale.value = 2.2;
        runOnJS(onZoomChange)(true);
      }
    });

  const singleTap = Gesture.Tap()
    .numberOfTaps(1)
    .requireExternalGestureToFail(doubleTap)
    .onEnd(() => {
      runOnJS(onSingleTap)();
    });

  const composed = Gesture.Simultaneous(
    pinchGesture,
    panGesture,
    Gesture.Exclusive(doubleTap, singleTap)
  );

  const imageAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[styles.slide, imageAnimStyle]}>
        <Image
          source={{ uri: photo.uri }}
          style={styles.fullImage}
          contentFit="contain"
          transition={150}
        />
      </Animated.View>
    </GestureDetector>
  );
}

/**
 * PhotoDetailScreen
 * - Full-bleed dark canvas with pinch-to-zoom, double-tap zoom, and horizontal swipe.
 * - Bottom glass panel showing category, description, tags, date.
 * - Thumb-zone actions: Edit, Share, Delete (confirm sheet + 5s Undo snackbar).
 */
export function PhotoDetailScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'PhotoDetail'>>();
  const haptics = useHaptics();

  const allPhotos = useLumoStore((s) => s.photos);
  const categories = useLumoStore((s) => s.categories);
  const deletePhotoWithUndo = useLumoStore((s) => s.deletePhotoWithUndo);
  const showSnackbar = useLumoStore((s) => s.showSnackbar);

  const orderedPhotos = useMemo(() => {
    const ids = route.params.photoIds;
    if (ids && ids.length > 0) {
      const map = new Map(allPhotos.map((p) => [p.id, p]));
      return ids
        .map((id) => map.get(id))
        .filter((p): p is PhotoItem => Boolean(p));
    }
    return allPhotos;
  }, [allPhotos, route.params.photoIds]);

  const initialIndex = useMemo(() => {
    const idx = orderedPhotos.findIndex((p) => p.id === route.params.photoId);
    return idx >= 0 ? idx : 0;
  }, [orderedPhotos, route.params.photoId]);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const safeIndex = Math.min(
    currentIndex,
    Math.max(0, orderedPhotos.length - 1)
  );
  const [isZoomed, setIsZoomed] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const listRef = useRef<FlatList<PhotoItem>>(null);

  const currentPhoto = orderedPhotos[safeIndex];
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  if (!currentPhoto) {
    return (
      <View style={[styles.emptyRoot, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Photo not found</Text>
      </View>
    );
  }

  const currentCategory = currentPhoto.categoryId
    ? categoryMap.get(currentPhoto.categoryId)
    : undefined;

  const handleShare = async () => {
    haptics.light();
    try {
      if (
        Platform.OS !== 'web' &&
        currentPhoto.uri.startsWith('file://') &&
        (await Sharing.isAvailableAsync())
      ) {
        await Sharing.shareAsync(currentPhoto.uri, {
          dialogTitle: 'Share photo from Lumo',
        });
      } else {
        await Share.share({
          message: currentPhoto.description || 'Shared from Lumo',
          url: currentPhoto.uri,
        });
      }
    } catch {
      showSnackbar({
        message: 'Could not open share sheet on this device.',
        variant: 'error',
      });
    }
  };

  const handleConfirmDelete = async () => {
    setConfirmDeleteOpen(false);
    haptics.warning();
    const targetId = currentPhoto.id;
    await deletePhotoWithUndo(targetId);
    navigation.goBack();
  };

  return (
    <View style={[styles.root, { backgroundColor: '#000000' }]}>
      <FlatList
        ref={listRef}
        data={orderedPhotos}
        horizontal
        pagingEnabled
        scrollEnabled={!isZoomed}
        initialScrollIndex={initialIndex}
        getItemLayout={(_data, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(e) => {
          const next = Math.round(
            e.nativeEvent.contentOffset.x / SCREEN_WIDTH
          );
          if (next !== currentIndex) {
            setCurrentIndex(next);
            setIsZoomed(false);
          }
        }}
        renderItem={({ item }) => (
          <ZoomablePhotoSlide
            photo={item}
            onZoomChange={setIsZoomed}
            onSingleTap={() => setChromeVisible((v) => !v)}
          />
        )}
      />

      {chromeVisible ? (
        <>
          {/* Top Navigation Bar */}
          <View
            style={[
              styles.topBar,
              { paddingTop: Math.max(insets.top, spacing.md) + spacing.xs },
            ]}
          >
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back to library"
              style={styles.topCircleBtn}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>

            <View style={styles.counterPill}>
              <Text style={styles.counterText}>
                {safeIndex + 1} / {orderedPhotos.length}
              </Text>
            </View>
          </View>

          {/* Bottom Glass Panel */}
          <View
            style={[
              styles.bottomGlass,
              {
                borderColor: colors.borderStrong,
                paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.xs,
              },
            ]}
          >
            {Platform.OS !== 'web' ? (
              <BlurView
                intensity={32}
                tint={isDark ? 'dark' : 'dark'}
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            <View style={styles.metaHeader}>
              {currentCategory ? (
                <Chip
                  label={currentCategory.name}
                  compact
                  leftIcon={
                    <Ionicons
                      name={currentCategory.icon}
                      size={13}
                      color={colors.textSecondary}
                    />
                  }
                />
              ) : (
                <Chip label="Uncategorized" compact />
              )}
              <Text style={styles.dateText}>
                {formatDate(currentPhoto.createdAt)}
              </Text>
            </View>

            <Text style={styles.description} numberOfLines={3}>
              {currentPhoto.description || 'No description added yet.'}
            </Text>

            {currentPhoto.tags.length > 0 ? (
              <View style={styles.tagsWrap}>
                {currentPhoto.tags.map((tag) => (
                  <View key={tag} style={styles.tagPill}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Actions in thumb zone (Fitts's Law: >=48dp, 8dp+ gap) */}
            <View style={styles.actionRow}>
              <Pressable
                onPress={() =>
                  navigation.navigate('LabelPhoto', {
                    photoId: currentPhoto.id,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel="Edit labels"
                style={({ pressed }) => [
                  styles.actionBtn,
                  { opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <Ionicons name="create-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionLabel}>Edit</Text>
              </Pressable>

              <Pressable
                onPress={handleShare}
                accessibilityRole="button"
                accessibilityLabel="Share photo"
                style={({ pressed }) => [
                  styles.actionBtn,
                  { opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <Ionicons name="share-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionLabel}>Share</Text>
              </Pressable>

              <Pressable
                onPress={() => setConfirmDeleteOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Delete photo"
                style={({ pressed }) => [
                  styles.actionBtn,
                  styles.deleteBtn,
                  {
                    backgroundColor: colors.errorBg,
                    borderColor: colors.errorBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color={colors.accent}
                />
                <Text style={[styles.actionLabel, { color: '#FFFFFF' }]}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}

      <ConfirmDialog
        visible={confirmDeleteOpen}
        title="Delete photo?"
        message="This removes the photo from Lumo. You'll have 5 seconds to undo."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  emptyRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topCircleBtn: {
    width: HIT_TARGET_MIN,
    height: HIT_TARGET_MIN,
    borderRadius: 24,
    backgroundColor: 'rgba(10, 10, 10, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.chip,
    backgroundColor: 'rgba(10, 10, 10, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  bottomGlass: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    borderRadius: radius.sheet,
    borderWidth: 1,
    backgroundColor: 'rgba(18, 18, 18, 0.78)',
    overflow: 'hidden',
    padding: spacing.md,
  },
  metaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  dateText: {
    color: 'rgba(255, 255, 255, 0.64)',
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '500',
  },
  description: {
    color: '#FFFFFF',
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '400',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  tagText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  actionBtn: {
    flex: 1,
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  deleteBtn: {
    borderWidth: 1,
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
  },
});
