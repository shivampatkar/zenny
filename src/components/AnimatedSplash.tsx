import React, { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { ClipPath, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

const WORDMARK_LIGHT = require("../../assets/branding/logo/wordmark-light.png");
const WORDMARK_DARK = require("../../assets/branding/logo/wordmark-dark.png");

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** Exact vector ribbon paths from assets/zenny-brand-assets/logo/symbol-*.svg. */
export const ZENNY_RIBBON_PATHS = {
  top: "M32 77 C32 51 54 34 80 34 H180 C207 34 224 52 224 76 L164 94 H58 C42 99 32 91 32 77Z",
  mid: "M180 34 C218 34 235 67 217 92 C205 110 181 124 156 141 L78 194 C59 207 57 216 78 222 C47 222 28 204 32 180 C35 160 54 143 77 127 L169 64 C190 50 194 39 180 34Z",
  bottom: "M32 180 L100 162 H194 C212 162 224 173 224 190 C224 210 207 222 184 222 H78 C50 222 32 206 32 180Z",
} as const;

export const ZENNY_SPLASH_PALETTES = {
  light: {
    background: "#F7F4EF",
    tagline: "#625D69",
    topStops: ["#514191", "#342663"] as const,
    midStops: ["#C5B8FF", "#514191"] as const,
    bottomStops: ["#342663", "#514191"] as const,
  },
  dark: {
    background: "#17161D",
    tagline: "#BDB6C6",
    topStops: ["#C5B8FF", "#8977CF"] as const,
    midStops: ["#ECE9FA", "#C5B8FF"] as const,
    bottomStops: ["#8977CF", "#C5B8FF"] as const,
  },
} as const;

const SYMBOL_SIZE = 152;
const WORDMARK_WIDTH = 176;
const WORDMARK_HEIGHT = Math.round((WORDMARK_WIDTH * 184) / 674);
const FADE_OUT_DURATION_MS = 160;

export interface AnimatedSplashProps {
  /** Whether the currently active cold-start surface should use the dark brand palette. */
  isDark: boolean;
  /** True once fonts, theme preference, auth state, and initial ledgers (or retry UI) are ready. */
  ready: boolean;
  /** Called once the splash surface has laid out so native SplashScreen.hideAsync() leaves no flash. */
  onLayoutReady?: () => void;
  /** Called once the splash finishes fading out (or immediately when reduced motion + ready). */
  onComplete: () => void;
}

/**
 * Cold-start animated brand splash overlay using progressive SVG ribbon ClipPaths,
 * theme-matched wordmark lockup, reduced-motion compliance, and fast-ready exit.
 */
export const AnimatedSplash: React.FC<AnimatedSplashProps> = ({
  isDark,
  ready,
  onLayoutReady,
  onComplete,
}) => {
  const reduceMotion = useReducedMotion();
  const palette = isDark ? ZENNY_SPLASH_PALETTES.dark : ZENNY_SPLASH_PALETTES.light;
  const wordmarkSource = isDark ? WORDMARK_DARK : WORDMARK_LIGHT;

  const hasSignaledLayoutRef = useRef(false);
  const hasStartedExitRef = useRef(false);
  const hasCompletedRef = useRef(false);
  const isUnmountedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const topReveal = useSharedValue(reduceMotion ? 1 : 0);
  const midReveal = useSharedValue(reduceMotion ? 1 : 0);
  const bottomReveal = useSharedValue(reduceMotion ? 1 : 0);
  const wordmarkOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const wordmarkY = useSharedValue(reduceMotion ? 0 : 10);
  const taglineOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const taglineY = useSharedValue(reduceMotion ? 0 : 6);
  const lockupScale = useSharedValue(reduceMotion ? 1 : 0.98);
  const overlayOpacity = useSharedValue(1);

  const finishOnce = () => {
    if (isUnmountedRef.current || hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    isUnmountedRef.current = false;

    if (reduceMotion) {
      topReveal.set(1);
      midReveal.set(1);
      bottomReveal.set(1);
      wordmarkOpacity.set(1);
      wordmarkY.set(0);
      taglineOpacity.set(1);
      taglineY.set(0);
      lockupScale.set(1);
    } else {
      topReveal.set(withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }));
      midReveal.set(
        withDelay(220, withTiming(1, { duration: 400, easing: Easing.inOut(Easing.cubic) }))
      );
      bottomReveal.set(
        withDelay(520, withTiming(1, { duration: 330, easing: Easing.out(Easing.cubic) }))
      );
      wordmarkOpacity.set(
        withDelay(650, withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) }))
      );
      wordmarkY.set(
        withDelay(650, withTiming(0, { duration: 350, easing: Easing.out(Easing.cubic) }))
      );
      taglineOpacity.set(
        withDelay(950, withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) }))
      );
      taglineY.set(
        withDelay(950, withTiming(0, { duration: 350, easing: Easing.out(Easing.cubic) }))
      );
      lockupScale.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    }

    return () => {
      isUnmountedRef.current = true;
      cancelAnimation(topReveal);
      cancelAnimation(midReveal);
      cancelAnimation(bottomReveal);
      cancelAnimation(wordmarkOpacity);
      cancelAnimation(wordmarkY);
      cancelAnimation(taglineOpacity);
      cancelAnimation(taglineY);
      cancelAnimation(lockupScale);
      cancelAnimation(overlayOpacity);
    };
  }, [
    reduceMotion,
    topReveal,
    midReveal,
    bottomReveal,
    wordmarkOpacity,
    wordmarkY,
    taglineOpacity,
    taglineY,
    lockupScale,
    overlayOpacity,
  ]);

  useEffect(() => {
    if (!ready || hasStartedExitRef.current) return;
    hasStartedExitRef.current = true;

    if (reduceMotion) {
      finishOnce();
      return;
    }

    overlayOpacity.set(
      withTiming(
        0,
        { duration: FADE_OUT_DURATION_MS, easing: Easing.out(Easing.quad) },
        (finished) => {
          if (finished) {
            runOnJS(finishOnce)();
          }
        }
      )
    );
  }, [ready, reduceMotion, overlayOpacity]);

  const topClipProps = useAnimatedProps(() => ({
    width: 256 * topReveal.get(),
  }));

  // Mid diagonal sweeps from upper-right (256, 0) down to bottom-left (0, 256).
  const midClipProps = useAnimatedProps(() => {
    const progress = midReveal.get();
    return {
      x: 256 * (1 - progress),
      width: 256 * progress,
      height: 56 + 200 * progress,
    };
  });

  const bottomClipProps = useAnimatedProps(() => ({
    width: 256 * bottomReveal.get(),
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.get(),
  }));

  const lockupStyle = useAnimatedStyle(() => ({
    transform: [{ scale: lockupScale.get() }],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.get(),
    transform: [{ translateY: wordmarkY.get() }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.get(),
    transform: [{ translateY: taglineY.get() }],
  }));

  const handleLayout = () => {
    if (hasSignaledLayoutRef.current) return;
    hasSignaledLayoutRef.current = true;
    onLayoutReady?.();
  };

  return (
    <Animated.View
      testID="animated-splash"
      pointerEvents={ready ? "none" : "auto"}
      onLayout={handleLayout}
      accessibilityLabel="Zenny Money made simple"
      style={[
        styles.overlay,
        { backgroundColor: palette.background },
        overlayStyle,
      ]}
    >
      <Animated.View style={[styles.lockup, lockupStyle]}>
        <View style={styles.symbolBox}>
          <Svg
            testID="animated-splash-symbol"
            width={SYMBOL_SIZE}
            height={SYMBOL_SIZE}
            viewBox="0 0 256 256"
            accessible={false}
          >
            <Defs>
              <LinearGradient id="zennySplashTop" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={palette.topStops[0]} />
                <Stop offset="1" stopColor={palette.topStops[1]} />
              </LinearGradient>
              <LinearGradient id="zennySplashMid" x1="0" y1="1" x2="1" y2="0">
                <Stop offset="0" stopColor={palette.midStops[0]} />
                <Stop offset="1" stopColor={palette.midStops[1]} />
              </LinearGradient>
              <LinearGradient id="zennySplashBottom" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={palette.bottomStops[0]} />
                <Stop offset="1" stopColor={palette.bottomStops[1]} />
              </LinearGradient>

              <ClipPath id="zennySplashClipTop">
                <AnimatedRect x={0} y={0} height={105} animatedProps={topClipProps} />
              </ClipPath>
              <ClipPath id="zennySplashClipMid">
                <AnimatedRect y={0} animatedProps={midClipProps} />
              </ClipPath>
              <ClipPath id="zennySplashClipBottom">
                <AnimatedRect x={0} y={150} height={106} animatedProps={bottomClipProps} />
              </ClipPath>
            </Defs>

            <Path
              testID="ribbon-top"
              fill="url(#zennySplashTop)"
              clipPath="url(#zennySplashClipTop)"
              d={ZENNY_RIBBON_PATHS.top}
            />
            <Path
              testID="ribbon-bottom"
              fill="url(#zennySplashBottom)"
              clipPath="url(#zennySplashClipBottom)"
              d={ZENNY_RIBBON_PATHS.bottom}
            />
            <Path
              testID="ribbon-mid"
              fill="url(#zennySplashMid)"
              clipPath="url(#zennySplashClipMid)"
              d={ZENNY_RIBBON_PATHS.mid}
            />
          </Svg>
        </View>

        <Animated.View style={[styles.wordmarkWrap, wordmarkStyle]}>
          <Image
            testID="animated-splash-wordmark"
            source={wordmarkSource}
            contentFit="contain"
            style={styles.wordmark}
            accessible={false}
          />
        </Animated.View>

        <Animated.View style={[styles.taglineWrap, taglineStyle]}>
          <Text style={[styles.tagline, { color: palette.tagline }]}>
            Money made simple.
          </Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    elevation: 1000,
    justifyContent: "center",
    alignItems: "center",
  },
  lockup: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  symbolBox: {
    width: SYMBOL_SIZE,
    height: SYMBOL_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  wordmarkWrap: {
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  wordmark: {
    width: WORDMARK_WIDTH,
    height: WORDMARK_HEIGHT,
  },
  taglineWrap: {
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tagline: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.1,
    textAlign: "center",
  },
});
