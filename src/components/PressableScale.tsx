import React from "react";
import { GestureResponderEvent, Pressable, PressableProps, StyleProp, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

interface PressableScaleProps extends Omit<PressableProps, "style" | "children"> {
  children: React.ReactNode;
  /** Style applied to the outer Pressable wrapper (e.g. flex: 1). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Style applied to the animated wrapper (layout, background, radius...). */
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed. */
  pressedScale?: number;
  /** Light haptic tick on press. */
  haptic?: boolean;
}

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 } as const;

/**
 * Pressable with a spring scale-down on press. Runs on the UI thread (transform only).
 */
export const PressableScale: React.FC<PressableScaleProps> = ({
  children,
  containerStyle,
  style,
  pressedScale = 0.96,
  haptic = false,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}) => {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      style={containerStyle}
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        if (!reduceMotion) scale.set(withSpring(pressedScale, SPRING));
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        if (!reduceMotion) scale.set(withSpring(1, SPRING));
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(e);
      }}
    >
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
};
