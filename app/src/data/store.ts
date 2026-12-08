import { create } from 'zustand';
import type { CategoryIconName } from './categoryIcons';
import { InMemoryPhotoRepository } from './PhotoRepository';
import {
  copyPhotoToPrivateStorage,
  exportBackupToZip,
  importBackupFromZip,
  removePrivatePhotoIfOwned,
} from './photoStorage';
import type {
  AppSettings,
  Category,
  CreatePhotoInput,
  PhotoItem,
  PhotoLabelDraft,
  PhotoRepository,
  PhotoSearchQuery,
  PhotoSearchResult,
  UpdatePhotoInput,
} from './types';

export interface SnackbarState {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'default' | 'error';
  durationMs?: number;
}

interface LumoStoreState {
  photos: PhotoItem[];
  categories: Category[];
  allTags: string[];
  recentSearches: string[];
  draft: PhotoLabelDraft | null;
  settings: AppSettings;
  selectedCategoryId: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  storageBytes: number;
  snackbar: SnackbarState | null;
  addSheetOpen: boolean;
  tabBarVisible: boolean;

  bootstrap: () => Promise<void>;
  refresh: () => Promise<void>;
  setSelectedCategory: (categoryId: string | null) => void;
  completeOnboarding: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  saveDraft: (draft: PhotoLabelDraft | null) => void;

  addPhotos: (inputs: CreatePhotoInput[]) => Promise<PhotoItem[]>;
  updatePhoto: (id: string, patch: UpdatePhotoInput) => Promise<PhotoItem>;
  deletePhotoWithUndo: (id: string) => Promise<void>;
  deletePhotosWithUndo: (ids: string[]) => Promise<void>;
  searchPhotos: (query: PhotoSearchQuery) => Promise<PhotoSearchResult[]>;

  createCategory: (
    name: string,
    icon?: CategoryIconName,
    coverPhotoId?: string | null
  ) => Promise<Category>;
  updateCategory: (
    id: string,
    patch: { name?: string; icon?: CategoryIconName }
  ) => Promise<Category>;
  renameCategory: (id: string, newName: string) => Promise<Category>;
  deleteCategory: (
    id: string,
    reassignToCategoryId: string | null,
    deletePhotos?: boolean
  ) => Promise<void>;

  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  showSnackbar: (snackbar: Omit<SnackbarState, 'id'>) => void;
  hideSnackbar: () => void;
  setAddSheetOpen: (open: boolean) => void;
  setTabBarVisible: (visible: boolean) => void;

  exportBackupZip: () => Promise<string>;
  importBackupZip: (
    fileUri: string
  ) => Promise<{ photosImported: number; categoriesImported: number }>;
  clearAllData: () => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  hasCompletedOnboarding: false,
  theme: 'dark',
  defaultCameraBehavior: 'ask',
};

const pendingDeleteBatches = new Map<string, ReturnType<typeof setTimeout>>();

function schedulePrivateFilesCleanup(
  batchKey: string,
  removedPhotos: PhotoItem[]
): void {
  const timer = setTimeout(() => {
    for (const photo of removedPhotos) {
      removePrivatePhotoIfOwned(photo.uri);
    }
    pendingDeleteBatches.delete(batchKey);
  }, 5200);
  pendingDeleteBatches.set(batchKey, timer);
}

/**
 * Singleton repository instance.
 * Swap `InMemoryPhotoRepository` here for `SqlitePhotoRepository` when enabling expo-sqlite + FTS5.
 */
let currentSettingsSnapshot: AppSettings = DEFAULT_SETTINGS;
export const photoRepository: PhotoRepository = new InMemoryPhotoRepository(
  () => currentSettingsSnapshot
);

async function syncDerivedState(
  set: (partial: Partial<LumoStoreState>) => void
) {
  const [photos, categories, allTags, storageBytes] = await Promise.all([
    photoRepository.listPhotos(),
    photoRepository.listCategories(),
    photoRepository.listAllTags(),
    photoRepository.getStorageUsageBytes(),
  ]);
  set({ photos, categories, allTags, storageBytes });
}

export const useLumoStore = create<LumoStoreState>((set, get) => ({
  photos: [],
  categories: [],
  allTags: [],
  recentSearches: [],
  draft: null,
  settings: DEFAULT_SETTINGS,
  selectedCategoryId: null,
  isLoading: true,
  isRefreshing: false,
  storageBytes: 0,
  snackbar: null,
  addSheetOpen: false,
  tabBarVisible: true,

  bootstrap: async () => {
    set({ isLoading: true });
    await photoRepository.init();
    await syncDerivedState(set);
    set({ isLoading: false });
  },

  refresh: async () => {
    set({ isRefreshing: true });
    await new Promise((resolve) => setTimeout(resolve, 260));
    await syncDerivedState(set);
    set({ isRefreshing: false });
  },

  setSelectedCategory: (categoryId) => {
    set({ selectedCategoryId: categoryId });
  },

  completeOnboarding: () => {
    const next = { ...get().settings, hasCompletedOnboarding: true };
    currentSettingsSnapshot = next;
    set({ settings: next });
  },

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    currentSettingsSnapshot = next;
    set({ settings: next });
  },

  saveDraft: (draft) => {
    set({ draft });
  },

  addPhotos: async (inputs) => {
    const privateInputs = await Promise.all(
      inputs.map(async (item) => {
        const stored = await copyPhotoToPrivateStorage(item.uri);
        return {
          ...item,
          uri: stored.uri,
          sizeBytes: item.sizeBytes ?? stored.sizeBytes,
        };
      })
    );

    const created = await photoRepository.createPhotos(privateInputs);
    await syncDerivedState(set);
    set({ draft: null });
    return created;
  },

  updatePhoto: async (id, patch) => {
    const updated = await photoRepository.updatePhoto(id, patch);
    await syncDerivedState(set);
    return updated;
  },

  deletePhotoWithUndo: async (id) => {
    await get().deletePhotosWithUndo([id]);
  },

  deletePhotosWithUndo: async (ids) => {
    const removed = await photoRepository.deletePhotos(ids);
    if (removed.length === 0) return;

      const removedUris = new Set(removed.map((p) => p.uri));
      const currentDraft = get().draft;
      if (currentDraft) {
        const remainingAssets = currentDraft.assets.filter(
          (a) => !removedUris.has(a.uri)
        );
        set({
          draft:
            remainingAssets.length > 0
              ? { ...currentDraft, assets: remainingAssets }
              : null,
        });
      }

      await syncDerivedState(set);

      const batchKey = `del-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      schedulePrivateFilesCleanup(batchKey, removed);

      const label =
        removed.length === 1
          ? 'Photo deleted'
          : `${removed.length} photos deleted`;

      get().showSnackbar({
        message: label,
        actionLabel: 'Undo',
        durationMs: 5000,
        onAction: async () => {
            const timer = pendingDeleteBatches.get(batchKey);
            if (timer) {
              clearTimeout(timer);
              pendingDeleteBatches.delete(batchKey);
            }
            await photoRepository.restorePhotos(removed);
            await syncDerivedState(set);
            get().showSnackbar({
              message:
                removed.length === 1
                  ? 'Photo restored'
                  : `${removed.length} photos restored`,
              durationMs: 2200,
            });
          },
        });
    },

    searchPhotos: async (query) => {
      return photoRepository.searchPhotos(query);
    },

        createCategory: async (name, icon, coverPhotoId = null) => {
          const cat = await photoRepository.createCategory(name, icon, coverPhotoId);
          await syncDerivedState(set);
          return cat;
        },

            updateCategory: async (id, patch) => {
              const updated = await photoRepository.updateCategory(id, patch);
              await syncDerivedState(set);
              return updated;
            },

                renameCategory: async (id, newName) => {
                  const updated = await photoRepository.renameCategory(id, newName);
                  await syncDerivedState(set);
                  return updated;
                },

                    deleteCategory: async (id, reassignToCategoryId, deletePhotos = false) => {
                      const deletedPhotos = await photoRepository.deleteCategory(
                        id,
                        reassignToCategoryId,
                        deletePhotos
                      );

                      if (get().selectedCategoryId === id) {
                        set({ selectedCategoryId: null });
                      }

                      const currentDraft = get().draft;
                      if (currentDraft && currentDraft.categoryId === id) {
                        set({
                          draft: { ...currentDraft, categoryId: reassignToCategoryId },
                        });
                      }

                      await syncDerivedState(set);

                      if (deletedPhotos.length > 0) {
                        const batchKey = `cat-del-${Date.now()}`;
                        schedulePrivateFilesCleanup(batchKey, deletedPhotos);
                      }
                    },

                      addRecentSearch: (term) => {
                        const clean = term.trim();
                        if (!clean) return;
                        const prev = get().recentSearches.filter(
                          (item) => item.toLowerCase() !== clean.toLowerCase()
                        );
                        set({ recentSearches: [clean, ...prev].slice(0, 8) });
                      },

                        clearRecentSearches: () => {
                          set({ recentSearches: [] });
                        },

                          showSnackbar: (snackbar) => {
                            set({
                              snackbar: {
                                ...snackbar,
                                id: Date.now(),
                              },
                            });
                          },

                            hideSnackbar: () => {
                              set({ snackbar: null });
                            },

                              setAddSheetOpen: (open) => {
                                set({ addSheetOpen: open });
                              },

                                setTabBarVisible: (visible) => {
                                  if (get().tabBarVisible !== visible) {
                                    set({ tabBarVisible: visible });
                                  }
                                },

                                  exportBackupZip: async () => {
                                    const payload = await photoRepository.exportBackup();
                                    return exportBackupToZip(payload);
                                  },

                                    importBackupZip: async (fileUri) => {
                                      const payload = await importBackupFromZip(fileUri);
                                      const result = await photoRepository.importBackup(payload);
                                      await syncDerivedState(set);
                                      return result;
                                    },

                                        clearAllData: async () => {
                                          for (const timer of pendingDeleteBatches.values()) {
                                            clearTimeout(timer);
                                          }
                                          pendingDeleteBatches.clear();
                                          const existing = get().photos;
                                          await photoRepository.clearAllData();
                                          for (const p of existing) {
                                            removePrivatePhotoIfOwned(p.uri);
                                          }
                                          set({
                                            photos: [],
                                            categories: [],
                                            allTags: [],
                                            recentSearches: [],
                                            draft: null,
                                            selectedCategoryId: null,
                                            storageBytes: 0,
                                          });
                                        },
}));
