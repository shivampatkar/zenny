import React, { useEffect } from "react";
import { useTabBarClearance } from "./AppTabBar";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import Animated, {
  Easing,
  FadeInUp,
  FadeOutDown,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { create } from "zustand";
import * as Haptics from "expo-haptics";
import { useTheme, fonts } from "@/theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK_PATH_LENGTH = 26;

interface ToastState {
  visible: boolean;
  toastId: number;
  message: string;
  onUndo?: () => void;
  showToast: (message: string, onUndo?: () => void) => void;
  hideToast: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  toastId: 0,
  message: "",
  onUndo: undefined,
  showToast: (message, onUndo) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    set((state) => ({ visible: true, toastId: state.toastId + 1, message, onUndo }));
  },
  hideToast: () => set({ visible: false, onUndo: undefined }),
}));

export const showToast = (message: string, onUndo?: () => void) => {
  useToastStore.getState().showToast(message, onUndo);
};

const AnimatedCheckmark: React.FC<{ toastId: number; color: string }> = ({ toastId, color }) => {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 0 : CHECK_PATH_LENGTH);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(0);
      return;
    }
    progress.set(CHECK_PATH_LENGTH);
    progress.set(withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) }));
  }, [toastId, reduceMotion, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: progress.get(),
  }));

  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" accessible={false}>
      <AnimatedPath
        d="M5 13l4 4L19 7"
        stroke={color}
        strokeWidth={2.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={CHECK_PATH_LENGTH}
        animatedProps={animatedProps}
      />
    </Svg>
  );
};

export const Toast: React.FC = () => {
  const bottom = useTabBarClearance();
  const { colors } = useTheme();
  const { visible, toastId, message, onUndo, hideToast } = useToastStore();

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      hideToast();
    }, 4500);
    return () => clearTimeout(timer);
  }, [visible, toastId, hideToast]);

  if (!visible) return null;

  const handleUndo = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (onUndo) {
      onUndo();
    }
    hideToast();
  };

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom }]}>
      <Animated.View
        entering={FadeInUp.springify().damping(18)}
        exiting={FadeOutDown.duration(200)}
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={[styles.checkCircle, { backgroundColor: colors.primary + "1C" }]}>
          <AnimatedCheckmark toastId={toastId} color={colors.primary} />
        </View>

        <Text
          numberOfLines={2}
          style={[styles.message, { color: colors.text, fontFamily: fonts.medium }]}
        >
          {message}
        </Text>

        {onUndo && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Undo"
            style={styles.undoBtn}
            onPress={handleUndo}
            hitSlop={8}
            activeOpacity={0.7}
          >
            <Text style={[styles.undoText, { color: colors.primary, fontFamily: fonts.bold }]}>
              UNDO
            </Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 20,
    right: 20,
    alignItems: "center",
    zIndex: 9999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    maxWidth: 400,
    width: "100%",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    fontSize: 13,
    flex: 1,
  },
  undoBtn: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
