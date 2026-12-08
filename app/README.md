# Lumo

Offline-first Android app for capturing/choosing photos, labeling them with categories, descriptions, and tags, and searching them instantly on-device.

**Privacy guarantee:** Zero accounts, zero network calls, zero analytics. All photos are copied into app-private storage (`lumo_photos/`) and only local URIs and metadata are stored.

## Folder Structure

```text
frontend/
├── assets/                  # Minimal Lumo app icons & decorative onboarding collage tiles
├── src/
│   ├── theme/               # Color tokens (#0A0A0A / #FF5B2E), 4pt spacing, radius, type, motion, useTheme
│   ├── components/          # Reusable UI primitives (LumoLogo, CategoryIconPicker, PhotoCard, FloatingTabBar, etc.)
│   ├── screens/             # Onboarding, Home, AddPhotoSheet, LabelPhoto, PhotoDetail, Search, Categories, Profile
│   ├── navigation/          # Native stack + floating bottom tab bar configuration
│   ├── data/                # PhotoRepository interface, InMemoryPhotoRepository, category icons, Zustand store
│   └── hooks/               # useDebouncedValue, useHaptics, usePhotoPicker, useReduceMotion
├── App.tsx
└── app.json
```

## Running on Android

1. **Install dependencies** (already installed if cloned from workspace):
   ```bash
   cd frontend
   npm install
   ```

2. **Start Metro & launch on Android** (device via USB debugging or Android Studio emulator):
   ```bash
   npx expo start --android
   ```
   Or scan the QR code with **Expo Go** on Android.

3. **Optional native Android development build:**
   ```bash
   npx expo prebuild --platform android
   npx expo run:android
   ```

## Plugging In `expo-sqlite` + FTS5 Full-Text Search

Lumo's UI and Zustand store (`src/data/store.ts`) only talk to the typed `PhotoRepository` interface (`src/data/types.ts`), currently implemented by `InMemoryPhotoRepository` (`src/data/PhotoRepository.ts`).

To switch to persistent SQLite with FTS5 full-text search:

1. **Install `expo-sqlite`:**
   ```bash
   npx expo install expo-sqlite
   ```

2. **Create `src/data/SqlitePhotoRepository.ts` implementing `PhotoRepository`:**
   - Initialize tables in `init()`:
     ```sql
     CREATE TABLE IF NOT EXISTS categories (
       id TEXT PRIMARY KEY NOT NULL,
       name TEXT NOT NULL,
       cover_photo_id TEXT,
       created_at INTEGER NOT NULL
     );

     CREATE TABLE IF NOT EXISTS photos (
       id TEXT PRIMARY KEY NOT NULL,
       uri TEXT NOT NULL,
       width INTEGER NOT NULL,
       height INTEGER NOT NULL,
       category_id TEXT,
       description TEXT NOT NULL DEFAULT '',
       tags_json TEXT NOT NULL DEFAULT '[]',
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL,
       size_bytes INTEGER NOT NULL DEFAULT 0
     );

     CREATE VIRTUAL TABLE IF NOT EXISTS photos_fts USING fts5(
       photo_id UNINDEXED,
       description,
       tags,
       category_name,
       tokenize='unicode61 remove_diacritics 2'
     );
     ```
   - Keep `photos_fts` synchronized inside `createPhotos`, `updatePhoto`, `deletePhoto`, `restorePhoto`, and `renameCategory`.
   - Implement `searchPhotos(query)` with prefix FTS5 matching (e.g. `term*`) combined with SQL `WHERE` filters for `category_id` and `created_at` date ranges.

3. **Swap the singleton in `src/data/store.ts`:**
   Replace `new InMemoryPhotoRepository(...)` with `new SqlitePhotoRepository(...)`. No screen, hook, or component changes are required.
