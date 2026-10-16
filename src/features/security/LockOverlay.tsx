import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useTheme, fonts } from "@/theme";
import { useAppLock } from "./useAppLock";
import { Lock, Fingerprint } from "lucide-react-native";

export const LockOverlay: React.FC = () => {
  const { colors } = useTheme();
  const { isLocked, authenticate } = useAppLock();

  if (!isLocked) return null;

  return (
    <View style={[styles.overlay, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <Lock size={36} color={colors.primary} />
        </View>

        <View style={styles.textGroup}>
          <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
            Zenny is Locked
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
            Biometric verification is required to view your financial records.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.unlockButton, { backgroundColor: colors.primary }]}
          onPress={authenticate}
          activeOpacity={0.8}
        >
          <Fingerprint size={20} color={colors.onPrimary} />
          <Text style={[styles.unlockText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
            Unlock with Biometrics
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 99999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  content: {
    alignItems: "center",
    gap: 24,
    maxWidth: 320,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  textGroup: {
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 22,
    textAlign: "center",
  },
  sub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  unlockButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    height: 48,
    borderRadius: 14,
    gap: 8,
  },
  unlockText: {
    fontSize: 14,
  },
});
