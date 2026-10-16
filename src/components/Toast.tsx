import React, { useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import Animated, { FadeInUp, FadeOutDown } from "react-native-reanimated";
import { create } from "zustand";
import * as Haptics from "expo-haptics";
import { useTheme, fonts } from "@/theme";

interface ToastState {
  visible: boolean;
  message: string;
  onUndo?: () => void;
  showToast: (message: string, onUndo?: () => void) => void;
  hideToast: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  message: "",
  onUndo: undefined,
  showToast: (message, onUndo) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    set({ visible: true, message, onUndo });
  },
  hideToast: () => set({ visible: false, onUndo: undefined }),
}));

export const showToast = (message: string, onUndo?: () => void) => {
  useToastStore.getState().showToast(message, onUndo);
};

export const Toast: React.FC = () => {
  const { colors } = useTheme();
  const { visible, message, onUndo, hideToast } = useToastStore();

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      hideToast();
    }, 4500);
    return () => clearTimeout(timer);
  }, [visible, hideToast]);

  if (!visible) return null;

  const handleUndo = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (onUndo) {
      onUndo();
    }
    hideToast();
  };

  return (
    <View pointerEvents="box-none" style={styles.container}>
      <Animated.View
        entering={FadeInUp.springify().damping(18)}
        exiting={FadeOutDown.duration(200)}
        style={[
          styles.toast,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.message, { color: colors.text, fontFamily: fonts.medium }]}
        >
          {message}
        </Text>

        {onUndo && (
          <TouchableOpacity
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
    bottom: 92, // Sits right above floating tab bar
    alignItems: "center",
    zIndex: 9999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    maxWidth: 380,
    width: "100%",
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  message: {
    fontSize: 13,
    flex: 1,
  },
  undoBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
