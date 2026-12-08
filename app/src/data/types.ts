import type { ThemeMode } from '../theme/tokens';
import type { CategoryIconName } from './categoryIcons';

/**
 * Core domain types for Lumo's offline-first local photo library.
 * Only local app-private URIs (or bundled local asset URIs for seeds) are stored.
 */

export interface Category {
  id: string;
  name: string;
  /** Icon representing the category across circles, chips, and category cards */
  icon: CategoryIconName;
  /** Optional photo ID used as the circular story-ring cover on Home */
  coverPhotoId: string | null;
  createdAt: number;
}

export interface PhotoItem {
  id: string;
  /** Local app-private file:// URI (or bundled local sample asset URI) */
  uri: string;
  width: number;
  height: number;
  categoryId: string | null;
  description: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  /** Approximate local storage footprint in bytes */
  sizeBytes: number;
}

export interface CreatePhotoInput {
  uri: string;
  width: number;
  height: number;
  categoryId: string | null;
  description: string;
  tags: string[];
  sizeBytes?: number;
}

export interface UpdatePhotoInput {
  categoryId?: string | null;
  description?: string;
  tags?: string[];
}

export type DateRangePreset = 'all' | '7d' | '30d' | '90d' | 'custom';

export interface PhotoSearchQuery {
  text?: string;
  categoryId?: string | null;
  tags?: string[];
  dateRange?: DateRangePreset;
  startDate?: number;
  endDate?: number;
}

export type SearchMatchField = 'description' | 'tags' | 'category';

export interface PhotoSearchResult {
  photo: PhotoItem;
  matchedFields: SearchMatchField[];
  score: number;
}

export interface DraftAsset {
  uri: string;
  width: number;
  height: number;
  sizeBytes?: number;
}

/**
 * Auto-saved draft when leaving Label Photo before saving (Postel's Law / Forgiveness).
 */
export interface PhotoLabelDraft {
  assets: DraftAsset[];
  categoryId: string | null;
  description: string;
  tags: string[];
  updatedAt: number;
}

export type DefaultCameraBehavior = 'ask' | 'camera' | 'gallery';

export interface AppSettings {
  hasCompletedOnboarding: boolean;
  theme: ThemeMode;
  defaultCameraBehavior: DefaultCameraBehavior;
}

export interface BackupPayload {
  version: 1;
  exportedAt: number;
  photos: PhotoItem[];
  categories: Category[];
  settings: AppSettings;
}

/**
 * Typed persistence abstraction for Lumo.
 * Currently backed by InMemoryPhotoRepository; swap for SqlitePhotoRepository
 * (expo-sqlite + FTS5 virtual table) without changing UI or store callers.
 */
export interface PhotoRepository {
  init(): Promise<void>;
  listPhotos(): Promise<PhotoItem[]>;
  getPhotoById(id: string): Promise<PhotoItem | null>;
  createPhotos(inputs: CreatePhotoInput[]): Promise<PhotoItem[]>;
  updatePhoto(id: string, patch: UpdatePhotoInput): Promise<PhotoItem>;
  deletePhoto(id: string): Promise<PhotoItem | null>;
  deletePhotos(ids: string[]): Promise<PhotoItem[]>;
  restorePhoto(photo: PhotoItem): Promise<void>;
  restorePhotos(photos: PhotoItem[]): Promise<void>;
  searchPhotos(query: PhotoSearchQuery): Promise<PhotoSearchResult[]>;

  listCategories(): Promise<Category[]>;
  createCategory(
    name: string,
    icon?: CategoryIconName,
    coverPhotoId?: string | null
  ): Promise<Category>;
  updateCategory(
    id: string,
    patch: { name?: string; icon?: CategoryIconName }
  ): Promise<Category>;
  renameCategory(id: string, newName: string): Promise<Category>;
  deleteCategory(
    id: string,
    reassignToCategoryId: string | null,
    deletePhotos?: boolean
  ): Promise<PhotoItem[]>;

  listAllTags(): Promise<string[]>;
  getStorageUsageBytes(): Promise<number>;
  exportBackup(): Promise<BackupPayload>;
  importBackup(payload: BackupPayload): Promise<{
    photosImported: number;
    categoriesImported: number;
  }>;
  clearAllData(): Promise<void>;
}
