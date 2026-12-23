import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { useKoaTheme } from '@/theme/ThemeContext';
import { FontFamily, Motion, Radii, Typography } from '@/theme/tokens';

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Apple-style segmented control with a smooth spring-sliding active pill.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors } = useKoaTheme();
  const [width, setWidth] = useState(0);
  const padding = 4;
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.key === value)
  );
  const segmentWidth = width > 0 ? (width - padding * 2) / options.length : 0;
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth > 0) {
      translateX.value = withSpring(activeIndex * segmentWidth, Motion.controlSpring);
    }
  }, [activeIndex, segmentWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceLow,
          borderColor: colors.glassSubtleBorder,
          padding,
        },
      ]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: segmentWidth,
              top: padding,
              bottom: padding,
              left: padding,
              backgroundColor: colors.segmentActiveBg,
              shadowColor: colors.shadowColor,
            },
            indicatorStyle,
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const selected = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) {
                Haptics.selectionAsync();
                onChange(opt.key);
              }
            }}
            style={styles.option}
          >
            <Text
              style={[
                styles.label,
                {
                  color: selected ? colors.segmentActiveText : colors.onSurfaceVariant,
                  fontFamily: selected ? FontFamily.bold : FontFamily.medium,
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    borderRadius: Radii.full,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  option: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
  },
  label: {
    ...Typography.labelSm,
  },
});
