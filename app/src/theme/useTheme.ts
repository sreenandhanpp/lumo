import { useColorScheme } from 'react-native';
import { useLumoStore } from '../data/store';
import { useReduceMotion } from '../hooks/useReduceMotion';
import {
  darkColors,
  lightColors,
  motion,
  radius,
  spacing,
  typography,
  type ColorPalette,
} from './tokens';

export interface ActiveTheme {
  colors: ColorPalette;
  isDark: boolean;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  motion: typeof motion;
  reduceMotion: boolean;
}

export function useTheme(): ActiveTheme {
  const themePref = useLumoStore((s) => s.settings.theme);
  const systemScheme = useColorScheme();
  const reduceMotion = useReduceMotion();

  const isDark =
    themePref === 'dark' || (themePref === 'system' && systemScheme !== 'light');

  return {
    colors: isDark ? darkColors : lightColors,
    isDark,
    spacing,
    radius,
    typography,
    motion,
    reduceMotion,
  };
}
