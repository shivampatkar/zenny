import React, { useEffect } from "react";
import { DimensionValue, StyleProp, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "@/theme";

interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Pulsing placeholder block for loading states (opacity only, UI thread). */
export const Skeleton: React.FC<SkeletonProps> = ({ width = "100%", height = 16, borderRadius = 8, style }) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 0.7 : 0.45);

  useEffect(() => {
    if (reduceMotion) return;
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.95, { duration: 800, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) })
        ),
        -1
      )
    );
  }, [reduceMotion, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius, backgroundColor: colors.surfaceElevated }, style, animatedStyle]}
    />
  );
};
