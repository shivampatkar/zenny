import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, fonts } from "@/theme";
import { Inbox } from "lucide-react-native";

export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 16 }]}>
      {/* Editorial In-Page Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
          Pending Inbox
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
          Review auto-captured Kotak UPI transactions
        </Text>
      </View>

      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <Inbox size={32} color={colors.primary} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          All Caught Up!
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
          When bank SMS or app notifications arrive, they will appear here with one-tap swipe approval.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 20,
    gap: 4,
  },
  title: {
    fontSize: 26,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
    marginTop: -40,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
});
