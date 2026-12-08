import { inferCategoryIcon, type CategoryIconName } from './categoryIcons';
import { createDefaultCategories } from './seed';
import type {
  AppSettings,
  BackupPayload,
  Category,
  CreatePhotoInput,
  PhotoItem,
  PhotoRepository,
  PhotoSearchQuery,
  PhotoSearchResult,
  SearchMatchField,
  UpdatePhotoInput,
} from './types';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/^#/, '');
}

/**
 * InMemoryPhotoRepository
 *
 * Implements the full PhotoRepository contract with 12 offline seed items.
 *
 * SQLite + FTS5 swap-in guide:
 * 1. Create `SqlitePhotoRepository implements PhotoRepository` using `expo-sqlite`.
 * 2. Store photos in `photos` table (id, uri, width, height, category_id, description, tags_json, created_at, updated_at, size_bytes).
 * 3. Create an FTS5 virtual table:
 *      CREATE VIRTUAL TABLE photos_fts USING fts5(
 *        photo_id UNINDEXED,
 *        description,
 *        tags,
 *        category_name,
 *        tokenize='unicode61 remove_diacritics 2'
 *      );
 * 4. Keep `photos_fts` synced in `createPhotos`, `updatePhoto`, `deletePhoto`, `restorePhoto`, and `renameCategory`.
 * 5. Replace the token matching inside `searchPhotos` with a prefix FTS5 MATCH query (`term*`).
 * 6. Swap the exported `photoRepository` singleton in `/src/data/index.ts`.
 */
export class InMemoryPhotoRepository implements PhotoRepository {
  private photos: PhotoItem[] = [];
  private categories: Category[] = [];
  private initialized = false;
  private getSettingsSnapshot: () => AppSettings;

  constructor(getSettingsSnapshot: () => AppSettings) {
    this.getSettingsSnapshot = getSettingsSnapshot;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.categories = createDefaultCategories();
    this.photos = [];
    this.initialized = true;
  }

  async listPhotos(): Promise<PhotoItem[]> {
    await this.init();
    return [...this.photos].sort((a, b) => b.createdAt - a.createdAt);
  }

  async getPhotoById(id: string): Promise<PhotoItem | null> {
    await this.init();
    return this.photos.find((p) => p.id === id) ?? null;
  }

  async createPhotos(inputs: CreatePhotoInput[]): Promise<PhotoItem[]> {
    await this.init();
    const now = Date.now();
    const created: PhotoItem[] = inputs.map((input, idx) => {
      const cleanTags = Array.from(
        new Set(input.tags.map(normalizeTag).filter(Boolean))
      );
      return {
        id: makeId('photo'),
        uri: input.uri,
        width: input.width || 1000,
        height: input.height || 1200,
        categoryId: input.categoryId,
        description: input.description.trim().slice(0, 200),
        tags: cleanTags,
        createdAt: now + idx,
        updatedAt: now + idx,
        sizeBytes: input.sizeBytes ?? 420_000,
      };
    });

    this.photos = [...created, ...this.photos];

    // Assign first created photo as cover if the target category has no cover yet
    for (const item of created) {
      if (item.categoryId) {
        const cat = this.categories.find((c) => c.id === item.categoryId);
        if (cat && !cat.coverPhotoId) {
          cat.coverPhotoId = item.id;
        }
      }
    }

    return created;
  }

  async updatePhoto(id: string, patch: UpdatePhotoInput): Promise<PhotoItem> {
    await this.init();
    const index = this.photos.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error(`Photo not found: ${id}`);
    }

    const existing = this.photos[index];
    const nextTags =
      patch.tags !== undefined
        ? Array.from(new Set(patch.tags.map(normalizeTag).filter(Boolean)))
        : existing.tags;

    const updated: PhotoItem = {
      ...existing,
      categoryId:
        patch.categoryId !== undefined ? patch.categoryId : existing.categoryId,
      description:
        patch.description !== undefined
          ? patch.description.trim().slice(0, 200)
          : existing.description,
      tags: nextTags,
      updatedAt: Date.now(),
    };

    this.photos[index] = updated;

    // If photo moved out of its old category and was its cover, reassign old category cover
    if (existing.categoryId && existing.categoryId !== updated.categoryId) {
      const oldCat = this.categories.find((c) => c.id === existing.categoryId);
      if (oldCat && oldCat.coverPhotoId === updated.id) {
        const replacement = this.photos.find((p) => p.categoryId === oldCat.id);
        oldCat.coverPhotoId = replacement?.id ?? null;
      }
    }

    if (updated.categoryId) {
      const cat = this.categories.find((c) => c.id === updated.categoryId);
      if (cat && !cat.coverPhotoId) {
        cat.coverPhotoId = updated.id;
      }
    }

    return updated;
  }

  async deletePhoto(id: string): Promise<PhotoItem | null> {
    const removed = await this.deletePhotos([id]);
    return removed[0] ?? null;
  }

  async deletePhotos(ids: string[]): Promise<PhotoItem[]> {
    await this.init();
    if (ids.length === 0) return [];
    const targetIds = new Set(ids);
    const removed: PhotoItem[] = [];
    const remaining: PhotoItem[] = [];

    for (const p of this.photos) {
      if (targetIds.has(p.id)) {
        removed.push(p);
      } else {
        remaining.push(p);
      }
    }

    if (removed.length === 0) return [];
    this.photos = remaining;

    // Reassign or clear category covers for any deleted photo
    for (const cat of this.categories) {
        if (cat.coverPhotoId && targetIds.has(cat.coverPhotoId)) {
          const replacement = this.photos.find((p) => p.categoryId === cat.id);
          cat.coverPhotoId = replacement?.id ?? null;
        }
      }

      return removed;
    }

  async restorePhoto(photo: PhotoItem): Promise < void> {
      await this.restorePhotos([photo]);
    }

  async restorePhotos(photos: PhotoItem[]): Promise < void> {
      await this.init();
        for (const photo of photos) {
          if (this.photos.some((p) => p.id === photo.id)) continue;
          this.photos.push(photo);
          if (photo.categoryId) {
            const cat = this.categories.find((c) => c.id === photo.categoryId);
            if (cat && !cat.coverPhotoId) {
              cat.coverPhotoId = photo.id;
            }
          }
        }
      }

  async searchPhotos(query: PhotoSearchQuery): Promise < PhotoSearchResult[] > {
        await this.init();
        const categoryMap = new Map(this.categories.map((c) => [c.id, c.name]));
        const normalizedQuery = normalizeText(query.text ?? '');
        const tokens = normalizedQuery ? normalizedQuery.split(' ') : [];

        const now = Date.now();
        const DAY = 24 * 60 * 60 * 1000;
        let minDate: number | undefined = query.startDate;
        let maxDate: number | undefined = query.endDate;

        if(query.dateRange === '7d') minDate = now - 7 * DAY;
        else if(query.dateRange === '30d') minDate = now - 30 * DAY;
        else if(query.dateRange === '90d') minDate = now - 90 * DAY;

        const requiredTags = (query.tags ?? []).map(normalizeTag).filter(Boolean);

        const results: PhotoSearchResult[] = [];

        for(const photo of this.photos) {
        if (query.categoryId && photo.categoryId !== query.categoryId) {
          continue;
        }

        if (minDate !== undefined && photo.createdAt < minDate) {
          continue;
        }

        if (maxDate !== undefined && photo.createdAt > maxDate) {
          continue;
        }

        if (requiredTags.length > 0) {
          const photoTags = new Set(photo.tags.map(normalizeTag));
          const hasAll = requiredTags.every((t) => photoTags.has(t));
          if (!hasAll) continue;
        }

        const categoryName = photo.categoryId
          ? categoryMap.get(photo.categoryId) ?? ''
          : '';

        if (tokens.length === 0) {
          results.push({
            photo,
            matchedFields: [],
            score: photo.createdAt,
          });
          continue;
        }

        const descLower = normalizeText(photo.description);
        const catLower = normalizeText(categoryName);
        const tagsLower = photo.tags.map(normalizeTag);

        const matchedFields = new Set<SearchMatchField>();
        let score = 0;
        let allTokensMatched = true;

        for (const token of tokens) {
          let tokenMatched = false;

          if (catLower.includes(token)) {
            matchedFields.add('category');
            score += catLower === token ? 10 : 6;
            tokenMatched = true;
          }

          for (const tag of tagsLower) {
            if (tag.includes(token)) {
              matchedFields.add('tags');
              score += tag === token ? 12 : 7;
              tokenMatched = true;
              break;
            }
          }

          if (descLower.includes(token)) {
            matchedFields.add('description');
            score += 5;
            tokenMatched = true;
          }

          if (!tokenMatched) {
            allTokensMatched = false;
            break;
          }
        }

        if (allTokensMatched) {
          results.push({
            photo,
            matchedFields: Array.from(matchedFields),
            score,
          });
        }
      }

      return results.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.photo.createdAt - a.photo.createdAt;
      });
    }

  async listCategories(): Promise < Category[] > {
      await this.init();
      return [...this.categories].sort((a, b) => a.createdAt - b.createdAt);
    }

  async createCategory(
      name: string,
      icon ?: CategoryIconName,
      coverPhotoId: string | null = null
    ): Promise < Category > {
      await this.init();
      const trimmed = name.trim();
      if(!trimmed) {
        throw new Error('Category name cannot be empty.');
      }

    const existing = this.categories.find(
        (c) => normalizeText(c.name) === normalizeText(trimmed)
      );
      if(existing) {
        return existing;
      }

    const cat: Category = {
        id: makeId('cat'),
        name: trimmed,
        icon: icon ?? inferCategoryIcon(trimmed),
        coverPhotoId,
        createdAt: Date.now(),
      };
      this.categories.push(cat);
      return cat;
    }

  async updateCategory(
      id: string,
      patch: { name?: string; icon?: CategoryIconName }
    ): Promise < Category > {
      await this.init();
      const cat = this.categories.find((c) => c.id === id);
      if(!cat) {
        throw new Error(`Category not found: ${id}`);
      }
    if(patch.name !== undefined) {
      const trimmed = patch.name.trim();
      if (!trimmed) {
        throw new Error('Category name cannot be empty.');
      }
      cat.name = trimmed;
    }
    if (patch.icon !== undefined) {
      cat.icon = patch.icon;
    }
    return { ...cat };
  }

  async renameCategory(id: string, newName: string): Promise<Category> {
    return this.updateCategory(id, { name: newName });
  }

  async deleteCategory(
    id: string,
    reassignToCategoryId: string | null,
      deletePhotos = false
  ): Promise < PhotoItem[] > {
      await this.init();
      this.categories = this.categories.filter((c) => c.id !== id);

      if(deletePhotos) {
        const idsToDelete = this.photos
          .filter((p) => p.categoryId === id)
          .map((p) => p.id);
        return this.deletePhotos(idsToDelete);
      }

    this.photos = this.photos.map((p) =>
        p.categoryId === id
          ? { ...p, categoryId: reassignToCategoryId, updatedAt: Date.now() }
          : p
      );

      if(reassignToCategoryId) {
        const target = this.categories.find((c) => c.id === reassignToCategoryId);
        if (target && !target.coverPhotoId) {
          const firstPhoto = this.photos.find(
            (p) => p.categoryId === reassignToCategoryId
          );
          target.coverPhotoId = firstPhoto?.id ?? null;
        }
      }

    return [];
    }

  async listAllTags(): Promise < string[] > {
      await this.init();
      const counts = new Map<string, number>();
      for(const p of this.photos) {
      for (const tag of p.tags) {
        const clean = normalizeTag(tag);
        if (clean) {
          counts.set(clean, (counts.get(clean) ?? 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }

  async getStorageUsageBytes(): Promise<number> {
    await this.init();
    return this.photos.reduce((sum, p) => sum + (p.sizeBytes || 0), 0);
  }

  async exportBackup(): Promise<BackupPayload> {
    await this.init();
    return {
      version: 1,
      exportedAt: Date.now(),
      photos: [...this.photos],
      categories: [...this.categories],
      settings: this.getSettingsSnapshot(),
    };
  }

  async importBackup(payload: BackupPayload): Promise<{
    photosImported: number;
    categoriesImported: number;
  }> {
    await this.init();
    if (!payload || payload.version !== 1) {
      throw new Error('Unsupported backup format.');
    }

    const existingCatIds = new Set(this.categories.map((c) => c.id));
    let categoriesImported = 0;
    for (const cat of payload.categories ?? []) {
      if (!existingCatIds.has(cat.id)) {
        this.categories.push({
          ...cat,
          icon: cat.icon ?? inferCategoryIcon(cat.name),
        });
        existingCatIds.add(cat.id);
        categoriesImported += 1;
      }
    }

    const existingPhotoIds = new Set(this.photos.map((p) => p.id));
    let photosImported = 0;
    for (const photo of payload.photos ?? []) {
      if (!existingPhotoIds.has(photo.id)) {
        this.photos.push(photo);
        existingPhotoIds.add(photo.id);
        photosImported += 1;
      }
    }

    return { photosImported, categoriesImported };
  }

  async clearAllData(): Promise<void> {
    this.photos = [];
    this.categories = [];
    this.initialized = true;
  }
}
