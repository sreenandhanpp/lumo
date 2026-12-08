import type { Category } from './types';

const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;

  /**
   * Default starter categories with appropriate icons and no dummy photos.
   */
  export function createDefaultCategories(): Category[] {
    return [
      {
        id: 'cat-ideas',
        name: 'Ideas',
        icon: 'bulb-outline',
        coverPhotoId: null,
        createdAt: NOW - 6 * DAY,
      },
      {
        id: 'cat-receipts',
        name: 'Receipts',
        icon: 'receipt-outline',
        coverPhotoId: null,
        createdAt: NOW - 5 * DAY,
      },
      {
        id: 'cat-travel',
        name: 'Travel',
        icon: 'airplane-outline',
        coverPhotoId: null,
        createdAt: NOW - 4 * DAY,
      },
      {
        id: 'cat-plants',
        name: 'Plants',
        icon: 'leaf-outline',
        coverPhotoId: null,
        createdAt: NOW - 3 * DAY,
      },
      {
        id: 'cat-workspace',
        name: 'Workspace',
        icon: 'laptop-outline',
        coverPhotoId: null,
        createdAt: NOW - 2 * DAY,
      },
      {
        id: 'cat-gear',
        name: 'Gear',
        icon: 'camera-outline',
        coverPhotoId: null,
        createdAt: NOW - 1 * DAY,
      },
    ];
  }

/**
 * Bundled abstract ambient artwork tiles used exclusively as the decorative
 * background collage on the first-launch Onboarding screen.
 */
export const ONBOARDING_COLLAGE_MODULES: number[] = [
    require('../../assets/samples/sample-01.jpg'),
    require('../../assets/samples/sample-02.jpg'),
    require('../../assets/samples/sample-03.jpg'),
    require('../../assets/samples/sample-04.jpg'),
    require('../../assets/samples/sample-05.jpg'),
    require('../../assets/samples/sample-08.jpg'),
  ];
