import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { FloatingTabBar, Snackbar } from '../components';
import { useLumoStore } from '../data/store';
import {
  AddPhotoSheet,
  CategoriesScreen,
  HomeScreen,
  LabelPhotoScreen,
  OnboardingScreen,
  PhotoDetailScreen,
  ProfileScreen,
  SearchScreen,
} from '../screens';
import { useTheme } from '../theme/useTheme';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <Tab.Screen
        name="LibraryTab"
        component={HomeScreen}
        options={{ title: 'Library' }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchScreen}
        options={{ title: 'Search' }}
      />
      <Tab.Screen
        name="CategoriesTab"
        component={CategoriesScreen}
        options={{ title: 'Categories' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

/**
 * RootNavigator
 * - Shows Onboarding once on initial launch, then swaps cleanly to MainTabs + modal detail/label routes.
 * - Keeps FloatingTabBar, AddPhotoSheet, and Snackbar mounted inside NavigationContainer.
 */
export function RootNavigator() {
  const { colors, isDark } = useTheme();
  const hasCompletedOnboarding = useLumoStore(
    (s) => s.settings.hasCompletedOnboarding
  );

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.border,
        notification: colors.accent,
      },
    };
  }, [colors, isDark]);

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
        }}
      >
        {!hasCompletedOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen
              name="LabelPhoto"
              component={LabelPhotoScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="PhotoDetail"
              component={PhotoDetailScreen}
              options={{ animation: 'fade' }}
            />
          </>
        )}
      </Stack.Navigator>

      {hasCompletedOnboarding ? <AddPhotoSheet /> : null}
      <Snackbar bottomOffset={hasCompletedOnboarding ? 94 : 24} />
    </NavigationContainer>
  );
}
