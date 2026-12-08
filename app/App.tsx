import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useLumoStore } from './src/data/store';
import { RootNavigator } from './src/navigation';
import { useTheme } from './src/theme';

function LumoShell() {
  const { isDark, colors } = useTheme();
  const bootstrap = useLumoStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return (
    <GestureHandlerRootView
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </GestureHandlerRootView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LumoShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
    root: {
      flex: 1,
    },
  });
