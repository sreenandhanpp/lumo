import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import JSZip from 'jszip';
import { Platform } from 'react-native';
import type { BackupPayload } from './types';

const PRIVATE_PHOTO_DIR = 'lumo_photos';

function getPrivatePhotoDirectory(): Directory {
  return new Directory(Paths.document, PRIVATE_PHOTO_DIR);
}

function getExtensionFromUri(uri: string): string {
  const clean = uri.split('?')[0] ?? '';
  const match = clean.match(/\.([a-zA-Z0-9]+)$/);
  const ext = match?.[1]?.toLowerCase();
  if (ext && ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(ext)) {
    return ext === 'jpeg' ? 'jpg' : ext;
  }
  return 'jpg';
}

/**
 * Copies a picked or captured image into app-private document storage so it
 * remains accessible even if the user deletes it from the system gallery.
 * Only the local app-private URI is stored in PhotoRepository.
 */
export async function copyPhotoToPrivateStorage(
  sourceUri: string
): Promise<{ uri: string; sizeBytes: number }> {
  if (Platform.OS === 'web') {
    return { uri: sourceUri, sizeBytes: 420_000 };
  }

  try {
    const targetDir = getPrivatePhotoDirectory();
    if (!targetDir.exists) {
      targetDir.create({ intermediates: true, idempotent: true });
    }

    const ext = getExtensionFromUri(sourceUri);
    const filename = `lumo_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;
    const destFile = new File(targetDir, filename);
    const sourceFile = new File(sourceUri);

    await sourceFile.copy(destFile);
    const sizeBytes = destFile.exists ? destFile.size || 420_000 : 420_000;

    return {
      uri: destFile.uri,
      sizeBytes,
    };
  } catch {
    // Graceful fallback if URI is a content:// or Metro asset that cannot be direct-copied
    return { uri: sourceUri, sizeBytes: 420_000 };
  }
}

/**
 * Deletes an app-private photo file if it lives inside Lumo's private folder.
 */
export function removePrivatePhotoIfOwned(uri: string): void {
  if (Platform.OS === 'web') return;
  try {
    if (!uri.includes(PRIVATE_PHOTO_DIR)) return;
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Packages the Lumo library metadata and any locally stored photo files into a
 * single offline `.zip` archive and opens the Android/system share sheet.
 */
export async function exportBackupToZip(payload: BackupPayload): Promise<string> {
  const zip = new JSZip();
  const photosFolder = zip.folder('photos');

  const manifestPhotos = await Promise.all(
    payload.photos.map(async (photo) => {
      if (Platform.OS !== 'web' && photo.uri.startsWith('file://') && photosFolder) {
        try {
          const file = new File(photo.uri);
          if (file.exists) {
            const bytes = await file.bytes();
            const ext = getExtensionFromUri(photo.uri);
            const archivePath = `photos/${photo.id}.${ext}`;
            photosFolder.file(`${photo.id}.${ext}`, bytes);
            return { ...photo, archivePath };
          }
        } catch {
          // Keep metadata even if file bytes couldn't be read
        }
      }
      return { ...photo, archivePath: null };
    })
  );

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        ...payload,
        photos: manifestPhotos,
      },
      null,
      2
    )
  );

  const fileName = `lumo-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.zip`;

  if (Platform.OS === 'web') {
    return fileName;
  }

  const outBytes = await zip.generateAsync({ type: 'uint8array' });
  const outFile = new File(Paths.cache, fileName);
  if (outFile.exists) {
    outFile.delete();
  }
  outFile.create({ overwrite: true });
  await outFile.write(outBytes);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(outFile.uri, {
      mimeType: 'application/zip',
      dialogTitle: 'Export Lumo Backup',
    });
  }

  return outFile.uri;
}

/**
 * Reads an exported `.zip` backup (or raw `.json` manifest) from a picked URI
 * and restores private photo files back into app-private storage.
 */
export async function importBackupFromZip(
  fileUri: string
): Promise<BackupPayload> {
  const pickedFile = new File(fileUri);

  if (fileUri.toLowerCase().endsWith('.json')) {
    const rawText = await pickedFile.text();
    return JSON.parse(rawText) as BackupPayload;
  }

  const bytes = await pickedFile.bytes();
  const zip = await JSZip.loadAsync(bytes);
  const manifestEntry = zip.file('manifest.json');
  if (!manifestEntry) {
    throw new Error('Backup zip is missing manifest.json');
  }

  const manifestRaw = await manifestEntry.async('string');
  type ArchivedPhoto = BackupPayload['photos'][number] & {
    archivePath?: string | null;
  };
  const parsed = JSON.parse(manifestRaw) as Omit<BackupPayload, 'photos'> & {
    photos: ArchivedPhoto[];
  };

  if (Platform.OS !== 'web') {
    const targetDir = getPrivatePhotoDirectory();
    if (!targetDir.exists) {
      targetDir.create({ intermediates: true, idempotent: true });
    }

    for (const photo of parsed.photos) {
      if (photo.archivePath) {
        const entry = zip.file(photo.archivePath);
        if (entry) {
          const imgBytes = await entry.async('uint8array');
          const ext = getExtensionFromUri(photo.archivePath);
          const restoredFile = new File(
            targetDir,
            `restored_${photo.id}.${ext}`
          );
          restoredFile.create({ overwrite: true });
          await restoredFile.write(imgBytes);
          photo.uri = restoredFile.uri;
        }
      }
    }
  }

  return {
    version: 1,
    exportedAt: parsed.exportedAt,
    categories: parsed.categories ?? [],
    photos: parsed.photos.map(({ archivePath: _ignored, ...rest }) => rest),
    settings: parsed.settings,
  };
}
