import { TextStyle } from "react-native";

/**
 * Plus Jakarta Sans, loaded in `src/app/_layout.tsx`.
 * Always use these per-weight family names; never combine `fontWeight` with them.
 */
export const fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
} as const;

export const typography = {
  hero: {
    fontFamily: fonts.extrabold,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1,
  } as TextStyle,
  display: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.5,
  } as TextStyle,
  title: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.3,
  } as TextStyle,
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
  } as TextStyle,
  bodyLarge: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
  } as TextStyle,
  body: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
  } as TextStyle,
  bodySmall: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  } as TextStyle,
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  } as TextStyle,
  micro: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2,
  } as TextStyle,
} as const;

export const tabularNumbersStyle: TextStyle = {
  fontVariant: ["tabular-nums"],
};
