import React, {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Colors, type ThemeColors, type ThemeMode } from './tokens';

export type ThemePreference = 'system' | ThemeMode;

export interface ThemeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  mode: ThemeMode;
  preference: ThemePreference;
  colors: ThemeColors;
  isDark: boolean;
  setPreference: (pref: ThemePreference) => void;
  toggleMode: (origin?: ThemeOrigin) => void;
}

const defaultThemeValue: ThemeContextValue = {
  mode: 'light',
  preference: 'system',
  colors: Colors.light,
  isDark: false,
  setPreference: () => {},
  toggleMode: () => {},
};

// Keep a single Context instance across Fast Refresh / async web chunks.
const globalForTheme = globalThis as typeof globalThis & {
  __koaThemeContext?: React.Context<ThemeContextValue>;
};
const ThemeContext =
  globalForTheme.__koaThemeContext ??
  (globalForTheme.__koaThemeContext = createContext<ThemeContextValue>(defaultThemeValue));

export function KoaThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [veilActive, setVeilActive] = useState(false);
  const [veilToDark, setVeilToDark] = useState(false);

  const veilOpacity = useSharedValue(0);
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (swapTimer.current) clearTimeout(swapTimer.current);
      if (endTimer.current) clearTimeout(endTimer.current);
    };
  }, []);

  const mode: ThemeMode =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const toggleMode = useCallback(
    (_origin?: ThemeOrigin) => {
      const nextMode: ThemeMode = mode === 'dark' ? 'light' : 'dark';

      if (swapTimer.current) clearTimeout(swapTimer.current);
      if (endTimer.current) clearTimeout(endTimer.current);

      setVeilToDark(nextMode === 'dark');
      setVeilActive(true);

      // Soft silk cross-fade veil masks the React tree re-render completely.
      veilOpacity.set(
        withSequence(
          withTiming(0.82, { duration: 140, easing: Easing.out(Easing.cubic) }),
          withTiming(0, { duration: 340, easing: Easing.inOut(Easing.cubic) })
        )
      );

      // Flip the theme as soon as the veil softens the screen so it feels instant & seamless.
      swapTimer.current = setTimeout(() => {
        startTransition(() => {
          setPreference(nextMode);
        });
      }, 90);

      endTimer.current = setTimeout(() => {
        setVeilActive(false);
      }, 520);
    },
    [mode, veilOpacity]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      preference,
      colors: Colors[mode],
      isDark: mode === 'dark',
      setPreference,
      toggleMode,
    }),
    [mode, preference, toggleMode]
  );

  const veilStyle = useAnimatedStyle(() => ({
    opacity: veilOpacity.value,
  }));

  return (
    <ThemeContext.Provider value={value}>
      <View style={styles.root}>
        {children}

        {veilActive ? (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.veil, veilStyle]}>
            <LinearGradient
              colors={
                veilToDark
                  ? ['#07162E', '#0D1533', '#031224']
                  : ['#E6F0FF', '#F0ECFF', '#E6F9F2']
              }
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ) : null}
      </View>
    </ThemeContext.Provider>
  );
}

export function useKoaTheme() {
  return useContext(ThemeContext);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  veil: {
    zIndex: 999,
  },
});
