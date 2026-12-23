import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';

import { FloatingReminderPill } from '@/components/StitchPills';
import {
  isNativeMonitorAvailable,
  subscribeNativeEvents,
  syncNativeConfig,
} from '@/services/nativeEngine';
import { initNotifications } from '@/services/notifications';
import { useKoaStore } from '@/store/useKoaStore';
import { KoaThemeProvider, useKoaTheme } from '@/theme/ThemeContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { isDark, colors } = useKoaTheme();
  const activePill = useKoaStore((s) => s.activePill);
  const dismissPill = useKoaStore((s) => s.dismissPill);
  const tickSecond = useKoaStore((s) => s.tickSecond);
  const addWater = useKoaStore((s) => s.addWater);
  const snoozeEyeBreak = useKoaStore((s) => s.snoozeEyeBreak);
  const ensureTodayRollover = useKoaStore((s) => s.ensureTodayRollover);
  const triggerPill = useKoaStore((s) => s.triggerPill);
  const blinkFrequency = useKoaStore((s) => s.blinkFrequency);
  const autoEscalateBlink = useKoaStore((s) => s.autoEscalateBlink);
  const eyeBreakIntervalMin = useKoaStore((s) => s.eyeBreakIntervalMin);
  const pauseDuringCalls = useKoaStore((s) => s.pauseDuringCalls);
  const quietHoursStart = useKoaStore((s) => s.quietHoursStart);
  const quietHoursEnd = useKoaStore((s) => s.quietHoursEnd);
  const pausedUntil = useKoaStore((s) => s.pausedUntil);

  useEffect(() => {
    if (fontsReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsReady]);

  // Initialize notification channels & interactive action buttons
  useEffect(() => {
    initNotifications();
    if (Platform.OS === 'web') return;

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const actionId = response.actionIdentifier;
      if (actionId === 'ADD_WATER_250') {
        addWater(250);
      } else if (actionId === 'START_BREAK') {
        router.push('/eye-break');
      } else if (actionId === 'SNOOZE_BREAK') {
        snoozeEyeBreak(5);
      } else if (response.notification.request.content.data?.kind === 'water') {
        router.push('/(tabs)/water');
      }
    });

    return () => sub.remove();
  }, [addWater, snoozeEyeBreak]);

  // Sync settings to the native Android Kotlin service whenever preferences change
  useEffect(() => {
    syncNativeConfig({
      blinkFrequency,
      autoEscalateBlink,
      eyeBreakIntervalMin,
      breakResetMinutes: 2,
      pauseDuringCalls,
      quietStart: quietHoursStart,
      quietEnd: quietHoursEnd,
      pausedUntilMs: pausedUntil ?? 0,
    });
  }, [
    autoEscalateBlink,
    blinkFrequency,
    eyeBreakIntervalMin,
    pauseDuringCalls,
    pausedUntil,
    quietHoursEnd,
    quietHoursStart,
  ]);

  // Subscribe to events emitted by the Kotlin foreground service (Phase 3)
  useEffect(() => {
    if (!isNativeMonitorAvailable()) return;
    return subscribeNativeEvents({
      onBlinkDue: () => triggerPill('blink'),
      onEyeBreakDue: () => router.push('/eye-break'),
    });
  }, [triggerPill]);

  // Live in-app foreground session ticker (supplements Expo Go / iOS / Web)
  useEffect(() => {
    ensureTodayRollover();
    let active = AppState.currentState === 'active';

    const appSub = AppState.addEventListener('change', (state) => {
      active = state === 'active';
      if (active) {
        ensureTodayRollover();
      }
    });

    const interval = setInterval(() => {
      if (active) {
        tickSecond();
      }
    }, 1000);

    return () => {
      appSub.remove();
      clearInterval(interval);
    };
  }, [ensureTodayRollover, tickSecond]);

  if (!fontsReady) return null;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="eye-break"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
          }}
        />
        <Stack.Screen
          name="onboarding"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="overlay-permission"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>

      {/* Global in-app Stitch animated reminder pills (Blink eye & Water drop) */}
      <FloatingReminderPill
        kind={activePill}
        onDismiss={dismissPill}
        onPress={() => {
          const current = activePill;
          dismissPill();
          if (current === 'water') {
            router.push('/(tabs)/water');
          }
        }}
      />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  return (
    <SafeAreaProvider>
      <KoaThemeProvider>
        <RootNavigator fontsReady={fontsLoaded || Boolean(fontError)} />
      </KoaThemeProvider>
    </SafeAreaProvider>
  );
}
