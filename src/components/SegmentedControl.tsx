import React from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";

interface SegmentedControlProps<T extends string> {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}

const SPRING = { damping: 22, stiffness: 260, mass: 0.7 } as const;
const PADDING = 4;

/** Pill segmented control with a spring-sliding selection indicator. */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const { colors, fonts } = useTheme();
  const reduceMotion = useReducedMotion();
  const segmentWidth = useSharedValue(0);
  const x = useSharedValue(0);
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value)
  );

  React.useEffect(() => {
    const target = activeIndex * segmentWidth.get();
    x.set(reduceMotion ? target : withSpring(target, SPRING));
  }, [activeIndex, reduceMotion, segmentWidth, x]);

  const onLayout = (e: LayoutChangeEvent) => {
    const width = (e.nativeEvent.layout.width - PADDING * 2) / options.length;
    segmentWidth.set(width);
    x.set(activeIndex * width);
  };

  const sliderStyle = useAnimatedStyle(() => ({
    width: segmentWidth.get(),
    transform: [{ translateX: x.get() }],
  }));

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="tablist"
      style={[styles.track, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Animated.View style={[styles.slider, { backgroundColor: colors.surfaceElevated }, sliderStyle]} />
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            style={styles.segment}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync();
              onChange(option.id);
            }}
          >
            <Text
              style={[
                styles.label,
                {
                  color: selected ? colors.text : colors.textSecondary,
                  fontFamily: selected ? fonts.bold : fonts.medium,
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: PADDING,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  slider: {
    position: "absolute",
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: 999,
  },
  segment: {
    flex: 1,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 13,
  },
});
