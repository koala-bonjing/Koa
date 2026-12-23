import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { PressableScale } from '@/components/PressableScale';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export interface PauseOption {
  label: string;
  sublabel: string;
  minutes: number | null;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

const PAUSE_OPTIONS: PauseOption[] = [
  { label: '30 minutes', sublabel: 'Quick focus sprint', minutes: 30, icon: 'timer-outline' },
  { label: '1 hour', sublabel: 'Meeting or movie', minutes: 60, icon: 'film-outline' },
  { label: '2 hours', sublabel: 'Deep work block', minutes: 120, icon: 'laptop-outline' },
  { label: 'Until tomorrow', sublabel: 'Resume after quiet hours', minutes: 720, icon: 'moon-outline' },
];

interface PauseSheetProps {
  visible: boolean;
  activeLabel: string | null;
  onSelect: (option: PauseOption) => void;
  onClose: () => void;
}

export function PauseSheet({ visible, activeLabel, onSelect, onClose }: PauseSheetProps) {
  const { colors, isDark } = useKoaTheme();
  const useNativeBlur = Platform.OS === 'ios';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          entering={SlideInDown.duration(260)}
          style={[
            styles.sheet,
            {
              backgroundColor: useNativeBlur ? colors.glassHeroFill : colors.glassSolidFallback,
              borderColor: colors.glassBorder,
            },
          ]}
        >
          {useNativeBlur ? (
            <BlurView
              intensity={72}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <LinearGradient
            pointerEvents="none"
            colors={[colors.glassRimTop, 'rgba(255,255,255,0.02)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />

          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.handle, { backgroundColor: colors.outlineVariant }]} />
            <Text style={[styles.title, { color: colors.onSurface }]}>Pause reminders</Text>
            <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
              Koa will stay quiet and resume automatically when the timer ends.
            </Text>

            <View style={styles.list}>
              {PAUSE_OPTIONS.map((opt) => (
                <PressableScale
                  key={opt.label}
                  haptic="selection"
                  onPress={() => onSelect(opt)}
                  style={[
                    styles.item,
                    {
                      backgroundColor: colors.surfaceLow,
                      borderColor: colors.glassSubtleBorder,
                    },
                  ]}
                >
                  <View style={styles.itemLeft}>
                    <View style={[styles.itemIcon, { backgroundColor: colors.surfaceHigh }]}>
                      <Ionicons name={opt.icon} size={18} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={[styles.itemLabel, { color: colors.onSurface }]}>
                        {opt.label}
                      </Text>
                      <Text style={[styles.itemSub, { color: colors.onSurfaceVariant }]}>
                        {opt.sublabel}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
                </PressableScale>
              ))}

              {activeLabel ? (
                <PressableScale
                  haptic="light"
                  onPress={() =>
                    onSelect({
                      label: 'Off',
                      sublabel: 'Resume',
                      minutes: null,
                      icon: 'play-outline',
                    })
                  }
                  style={[styles.resumeBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="play" size={16} color={colors.onPrimary} />
                  <Text style={[styles.resumeText, { color: colors.onPrimary }]}>
                    Resume reminders now
                  </Text>
                </PressableScale>
              ) : null}
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 18, 36, 0.44)',
    justifyContent: 'flex-end',
  },
  sheet: {
    overflow: 'hidden',
    borderTopLeftRadius: Radii.hero,
    borderTopRightRadius: Radii.hero,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm + 4,
    paddingBottom: Spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: Radii.full,
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.headlineMd,
  },
  subtitle: {
    ...Typography.bodySm,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  list: {
    gap: Spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md - 2,
    paddingVertical: 12,
    minHeight: 58,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
  },
  itemIcon: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    ...Typography.titleMd,
  },
  itemSub: {
    ...Typography.bodySm,
    marginTop: 1,
  },
  resumeBtn: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
    minHeight: 50,
  },
  resumeText: {
    ...Typography.labelLg,
  },
});
