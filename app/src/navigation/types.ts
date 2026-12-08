import type { NavigatorScreenParams } from '@react-navigation/native';
import type { DraftAsset } from '../data/types';

export type MainTabParamList = {
  LibraryTab: undefined;
  SearchTab: { initialTag?: string; initialCategoryId?: string } | undefined;
  CategoriesTab: undefined;
  ProfileTab: { initialSegment?: 'overview' | 'settings' } | undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  LabelPhoto: {
    assets?: DraftAsset[];
    photoId?: string;
    resumeDraft?: boolean;
  };
  PhotoDetail: {
    photoId: string;
    photoIds?: string[];
  };
};
