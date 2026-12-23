import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { useKoaTheme } from '@/theme/ThemeContext';
import { FontFamily, Radii, Spacing, Typography } from '@/theme/tokens';

interface BarChartProps {
  labels: string[];
  values: number[];
  color?: string;
  activeIndex?: number;
  height?: number;
  formatValue?: (val: number) => string;
}

function AnimatedBar({
  targetHeight,
  color,
  isActive,
  delayMs,
}: {
  targetHeight: number;
  color: string;
  isActive: boolean;
  delayMs: number;
}) {
  const barHeight = useSharedValue(0);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active) return;
      if (reduceMotion) {
        barHeight.value = targetHeight;
      } else {
        barHeight.value = withDelay(
          delayMs,
          withTiming(targetHeight, {
            duration: 520,
            easing: Easing.out(Easing.cubic),
          })
        );
      }
    });
    return () => {
      active = false;
    };
  }, [barHeight, delayMs, targetHeight]);

  const animStyle = useAnimatedStyle(() => ({
    height: barHeight.value,
    opacity: isActive ? 1 : 0.36,
  }));

  return <Animated.View style={[styles.bar, { backgroundColor: color }, animStyle]} />;
}

export function BarChart({
  labels,
  values,
  color,
  activeIndex,
  height = 92,
  formatValue,
}: BarChartProps) {
  const { colors } = useKoaTheme();
  const [selectedIdx, setSelectedIdx] = useState(activeIndex ?? values.length - 1);
  const maxVal = Math.max(...values, 1);
  const barColor = color ?? colors.primary;

  const selectedVal = values[selectedIdx] ?? 0;

  return (
    <View>
      {formatValue ? (
        <View style={styles.tooltipRow}>
          <View style={[styles.tooltipPill, { backgroundColor: colors.surfaceLow }]}>
            <Text style={[styles.tooltipText, { color: colors.onSurface }]}>
              {formatValue(selectedVal)}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.row}>
        {values.map((val, idx) => {
          const barH = Math.max(10, Math.round((val / maxVal) * height));
          const isActive = idx === selectedIdx;
          return (
            <Pressable
              key={`${labels[idx]}-${idx}`}
              onPress={() => {
                Haptics.selectionAsync();
                setSelectedIdx(idx);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${labels[idx]}: ${formatValue ? formatValue(val) : val}`}
              style={styles.col}
            >
              <View style={[styles.track, { height, backgroundColor: colors.track }]}>
                <AnimatedBar
                  targetHeight={barH}
                  color={barColor}
                  isActive={isActive}
                  delayMs={idx * 45}
                />
              </View>
              <Text
                style={[
                  styles.label,
                  {
                    color: isActive ? colors.onSurface : colors.onSurfaceVariant,
                    fontFamily: isActive ? FontFamily.bold : FontFamily.medium,
                  },
                ]}
              >
                {labels[idx]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tooltipRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: Spacing.xs,
  },
  tooltipPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  tooltipText: {
    ...Typography.labelSm,
    ...Typography.tabular,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs + 2,
    minHeight: 44,
  },
  track: {
    width: '100%',
    maxWidth: 26,
    borderRadius: Radii.full,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: Radii.full,
  },
  label: {
    ...Typography.labelSm,
  },
});
