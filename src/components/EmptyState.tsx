import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import type { LucideIcon } from "lucide-react-native";
import { useTheme } from "@/theme";

interface EmptyStateProps {
  Icon: LucideIcon;
  title: string;
  body: string;
}

/** One short line and one explanation, with a soft entrance. */
export const EmptyState: React.FC<EmptyStateProps> = ({ Icon, title, body }) => {
  const { colors, fonts } = useTheme();

  return (
    <View style={styles.wrap}>
      <Animated.View
        entering={ZoomIn.springify().damping(16)}
        style={[styles.iconBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Icon size={30} color={colors.textSecondary} strokeWidth={1.75} />
      </Animated.View>
      <Animated.Text
        entering={FadeInDown.delay(120).duration(350)}
        style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}
      >
        {title}
      </Animated.Text>
      <Animated.Text
        entering={FadeInDown.delay(200).duration(350)}
        style={[styles.body, { color: colors.textSecondary, fontFamily: fonts.regular }]}
      >
        {body}
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 56,
    gap: 10,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    textAlign: "center",
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
});
