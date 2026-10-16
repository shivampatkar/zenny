export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  positive: string;
  negative: string;
  warning: string;
  info: string;
  neutral: string;
}

export type ColorScheme = "light" | "dark";

export const colors: Record<ColorScheme, ThemeColors> = {
  dark: {
    background: "#0A0A0C", // Near-black canvas
    surface: "#121216", // Cards
    surfaceElevated: "#1A1A20", // Elevated cards, chips, sheets, tab bar pill
    border: "#26262E", // Hairline outlines & dividers
    text: "#F4F4F5", // Primary text & balances
    textSecondary: "#8B8B96", // Labels & metadata (5.5:1 on surface)
    primary: "#34D399", // Emerald accent: FAB, selected states, progress. Use sparingly.
    primaryPressed: "#2BB883",
    onPrimary: "#04130E", // Dark ink on emerald (9.9:1)
    positive: "#34D399", // Income, positive change, safe
    negative: "#F87171", // Losses and overspend
    warning: "#F5A524", // Budget limits, caution
    info: "#60A5FA", // Links, comparison, transfers
    neutral: "#8B8B96", // Inactive / neutral
  },
  light: {
    background: "#F5F5F7", // Soft off-white canvas
    surface: "#FFFFFF", // Cards
    surfaceElevated: "#EEEEF1", // Chips, tab bar pill, inset fills
    border: "#E4E4E8", // Hairline outlines & dividers
    text: "#0E0E11", // Primary text & balances
    textSecondary: "#62626C", // Labels & metadata (6:1 on surface)
    primary: "#087F58", // Deep emerald accent (5:1 with white)
    primaryPressed: "#066748",
    onPrimary: "#FFFFFF",
    positive: "#087F58",
    negative: "#DC2626",
    warning: "#B45309",
    info: "#2563EB",
    neutral: "#6B6B76",
  },
} as const;

/**
 * Hero card gradient. Same in both themes: the hero is always a rich dark card
 * with light text, which gives the app its colour on a near-black base.
 */
export const heroGradient = {
  stops: ["#0F5C45", "#0B3B2E", "#0A1F19"],
  glow: "rgba(52, 211, 153, 0.16)",
  text: "#FFFFFF",
  textMuted: "rgba(255, 255, 255, 0.72)",
  track: "rgba(255, 255, 255, 0.16)",
  chip: "rgba(255, 255, 255, 0.12)",
} as const;

export const categoryColors = {
  food: { dark: "#F97316", light: "#EA580C" },
  fuel: { dark: "#FBBF24", light: "#D97706" },
  bills: { dark: "#60A5FA", light: "#2563EB" },
  gym: { dark: "#C084FC", light: "#9333EA" },
  shopping: { dark: "#F472B6", light: "#DB2777" },
  travel: { dark: "#38BDF8", light: "#0284C7" },
  health: { dark: "#FB7185", light: "#E11D48" },
  education: { dark: "#818CF8", light: "#4F46E5" },
  entertainment: { dark: "#E879F9", light: "#C026D3" },
  udhaar: { dark: "#8B8B96", light: "#62626C" },
  others: { dark: "#64748B", light: "#475569" },
  neutral: { dark: "#8B8B96", light: "#6B6B76" },
} as const;

export type CategoryColorKey = keyof typeof categoryColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  card: 20,
  hero: 24,
  pill: 999,
} as const;
