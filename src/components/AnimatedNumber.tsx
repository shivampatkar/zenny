import React, { useEffect, useRef } from "react";
import { StyleProp, TextInput, TextInputProps, TextStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { formatMoney } from "@/lib/money";

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

/**
 * UI-thread twin of `formatMoney` for whole rupees (Indian grouping, no decimals).
 * Needed because `formatMoney` lives on the JS thread and the count-up runs on the UI thread.
 */
export function formatRupeesWorklet(paise: number): string {
  "worklet";
  const rupees = Math.round(Math.abs(paise) / 100);
  const digits = String(rupees);
  let grouped = digits;
  if (digits.length > 3) {
    let rest = digits.slice(0, -3);
    let out = "," + digits.slice(-3);
    while (rest.length > 2) {
      out = "," + rest.slice(-2) + out;
      rest = rest.slice(0, -2);
    }
    grouped = rest + out;
  }
  return (paise < 0 && rupees !== 0 ? "−₹" : "₹") + grouped;
}

interface AnimatedNumberProps {
  /** Amount in integer paise. */
  value: number;
  style?: StyleProp<TextStyle>;
  /** Duration of the first count-up, ms. */
  duration?: number;
  /** Animate later value changes too (period switch etc.). Defaults to true. */
  animateChanges?: boolean;
  /** Optional custom screen-reader label. */
  accessibilityLabel?: string;
}

/**
 * Money text that counts up once when its first real value arrives, then eases between changes.
 * Renders through a read-only TextInput so every frame is updated on the UI thread
 * without re-rendering React.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  style,
  duration = 700,
  animateChanges = true,
  accessibilityLabel,
}) => {
  const reduceMotion = useReducedMotion();
  const display = useSharedValue(0);
  const hasSettled = useRef(false);

  useEffect(() => {
    if (reduceMotion) {
      display.set(value);
      hasSettled.current = true;
      return;
    }
    if (!hasSettled.current) {
      // Wait for the first real (non-zero) value so the count-up plays on real data.
      if (value !== 0) {
        display.set(withTiming(value, { duration, easing: Easing.out(Easing.cubic) }));
        hasSettled.current = true;
      }
      return;
    }
    display.set(
      animateChanges ? withTiming(value, { duration: 350, easing: Easing.out(Easing.quad) }) : value
    );
  }, [value, reduceMotion, animateChanges, duration, display]);

  const animatedProps = useAnimatedProps(() => {
    const text = formatRupeesWorklet(display.get());
    // `text` is a native-only TextInput prop that is missing from TextInputProps typings.
    return { text, defaultValue: text } as Partial<TextInputProps>;
  });

  return (
    <AnimatedTextInput
      editable={false}
      pointerEvents="none"
      underlineColorAndroid="transparent"
      defaultValue={formatRupeesWorklet(0)}
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? formatMoney(value)}
      style={[{ padding: 0, margin: 0, includeFontPadding: false }, style]}
      animatedProps={animatedProps}
    />
  );
};
