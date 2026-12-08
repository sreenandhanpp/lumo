import type { Ionicons } from '@expo/vector-icons';

export type CategoryIconName = Extract<
  keyof typeof Ionicons.glyphMap,
  | 'folder-outline'
  | 'receipt-outline'
  | 'bulb-outline'
  | 'airplane-outline'
  | 'leaf-outline'
  | 'laptop-outline'
  | 'camera-outline'
  | 'document-text-outline'
  | 'book-outline'
  | 'cart-outline'
  | 'restaurant-outline'
  | 'home-outline'
  | 'car-outline'
  | 'musical-notes-outline'
  | 'fitness-outline'
  | 'sparkles-outline'
>;

export interface CategoryIconOption {
  name: CategoryIconName;
  label: string;
}

export const CATEGORY_ICON_OPTIONS: CategoryIconOption[] = [
  { name: 'bulb-outline', label: 'Ideas' },
  { name: 'receipt-outline', label: 'Receipts' },
  { name: 'airplane-outline', label: 'Travel' },
  { name: 'leaf-outline', label: 'Plants' },
  { name: 'laptop-outline', label: 'Workspace' },
  { name: 'camera-outline', label: 'Gear' },
  { name: 'document-text-outline', label: 'Documents' },
  { name: 'book-outline', label: 'Reading' },
  { name: 'cart-outline', label: 'Shopping' },
  { name: 'restaurant-outline', label: 'Food' },
  { name: 'home-outline', label: 'Home' },
  { name: 'car-outline', label: 'Auto' },
  { name: 'musical-notes-outline', label: 'Audio' },
  { name: 'fitness-outline', label: 'Health' },
  { name: 'sparkles-outline', label: 'Inspo' },
  { name: 'folder-outline', label: 'General' },
];

export const DEFAULT_CATEGORY_ICON: CategoryIconName = 'folder-outline';

/**
 * Picks a sensible default icon from a typed category name when the user
 * hasn't tapped a specific icon yet.
 */
export function inferCategoryIcon(name: string): CategoryIconName {
  const lower = name.trim().toLowerCase();
  if (!lower) return DEFAULT_CATEGORY_ICON;
  if (/receipt|invoice|tax|bill|expense/.test(lower)) return 'receipt-outline';
  if (/idea|brainstorm|concept|sketch|design/.test(lower)) return 'bulb-outline';
  if (/travel|trip|flight|vacation|hike|trail/.test(lower)) return 'airplane-outline';
  if (/plant|garden|flower|leaf|botanical/.test(lower)) return 'leaf-outline';
  if (/work|desk|office|setup|code|laptop/.test(lower)) return 'laptop-outline';
  if (/gear|camera|lens|tech|hardware/.test(lower)) return 'camera-outline';
  if (/doc|note|paper|id|passport|contract/.test(lower)) return 'document-text-outline';
  if (/book|read|study|library/.test(lower)) return 'book-outline';
  if (/shop|buy|wishlist|cart|store/.test(lower)) return 'cart-outline';
  if (/food|recipe|coffee|meal|cook|drink/.test(lower)) return 'restaurant-outline';
  if (/home|house|room|decor|furniture/.test(lower)) return 'home-outline';
  if (/car|auto|bike|parking|transit/.test(lower)) return 'car-outline';
  if (/music|vinyl|audio|sound/.test(lower)) return 'musical-notes-outline';
  if (/fit|gym|health|med|run/.test(lower)) return 'fitness-outline';
  if (/inspo|mood|art|fav/.test(lower)) return 'sparkles-outline';
  return DEFAULT_CATEGORY_ICON;
}
