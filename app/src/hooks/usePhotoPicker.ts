import * as ImagePicker from 'expo-image-picker';
import { useCallback } from 'react';
import { useLumoStore } from '../data/store';
import type { DraftAsset } from '../data/types';

/**
 * Wraps expo-image-picker for camera capture and multi-select gallery picking,
 * requesting permissions in-context with clear user-facing feedback.
 */
export function usePhotoPicker() {
  const showSnackbar = useLumoStore((s) => s.showSnackbar);

  const captureWithCamera = useCallback(async (): Promise<DraftAsset[] | null> => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showSnackbar({
        message: 'Camera permission is needed to take photos in Lumo.',
        variant: 'error',
      });
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets?.length) {
      return null;
    }

    return result.assets.map((asset) => ({
      uri: asset.uri,
      width: asset.width || 1000,
      height: asset.height || 1200,
      sizeBytes: asset.fileSize,
    }));
  }, [showSnackbar]);

  const pickFromGallery = useCallback(async (): Promise<DraftAsset[] | null> => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showSnackbar({
        message: 'Photo library permission is needed to pick local photos.',
        variant: 'error',
      });
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.9,
    });

    if (result.canceled || !result.assets?.length) {
      return null;
    }

    return result.assets.map((asset) => ({
      uri: asset.uri,
      width: asset.width || 1000,
      height: asset.height || 1200,
      sizeBytes: asset.fileSize,
    }));
  }, [showSnackbar]);

  return {
    captureWithCamera,
    pickFromGallery,
  };
}
