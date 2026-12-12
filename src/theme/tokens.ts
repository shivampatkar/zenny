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
  balanceCard: string;
  balanceCardText: string;
  balanceCardMuted: string;
  balanceCardChip: string;
  positive: string;
  negative: string;
  warning: string;
  info: string;
  neutral: string;
}

export type ColorScheme = "light" | "dark";

export const colors: Record<ColorScheme, ThemeColors> = {
  dark: {
    background: "#17161D", // Ink
    surface: "#211F28", // Elevated card surface
    surfaceElevated: "#2C2935", // Sheets, chips, subtle controls
    border: "#343140", // Hairline outlines & dividers
    text: "#F5F1EA", // Warm white
    textSecondary: "#BDB6C6", // Labels & metadata
    primary: "#C5B8FF", // Lilac accent
    primaryPressed: "#B09EFF",
    onPrimary: "#17161D", // Ink on lilac
    balanceCard: "#2A2638", // Flat plum balance card
    balanceCardText: "#F5F1EA",
    balanceCardMuted: "#BDB6C6",
    balanceCardChip: "rgba(245, 241, 234, 0.08)",
    positive: "#4ADE80", // Income, savings contributions, completed goals
    negative: "#F87171", // Over budget, failed save, deficit
    warning: "#F5A524", // Approaching limit, caution
    info: "#60A5FA", // Transfers & informational details
    neutral: "#BDB6C6", // Inactive / neutral
  },
  light: {
    background: "#F7F4EF", // Warm ivory
    surface: "#FFFFFF", // Cards
    surfaceElevated: "#EFECE5", // Warm inset chips, sheets, containers
    border: "#E3DDD3", // Hairline outlines & dividers
    text: "#24212B", // Charcoal
    textSecondary: "#625D69", // Labels & metadata
    primary: "#514191", // Indigo accent
    primaryPressed: "#413377",
    onPrimary: "#FFFFFF", // White on indigo
    balanceCard: "#ECE9FA", // Flat lavender balance card
    balanceCardText: "#24212B",
    balanceCardMuted: "#625D69",
    balanceCardChip: "rgba(81, 65, 145, 0.08)",
    positive: "#15803D", // Income, savings contributions, completed goals
    negative: "#DC2626", // Over budget, failed save, deficit
    warning: "#B45309", // Approaching limit, caution
    info: "#2563EB", // Transfers & informational details
    neutral: "#625D69", // Inactive / neutral
  },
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
  udhaar: { dark: "#BDB6C6", light: "#625D69" },
  others: { dark: "#64748B", light: "#475569" },
  neutral: { dark: "#BDB6C6", light: "#625D69" },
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
