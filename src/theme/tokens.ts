export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  primary: string;
  primarySecondary: string;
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
    background: "#0F2D23", // Deep forest green canvas
    surface: "#163A34", // Card surface
    surfaceElevated: "#1F4740", // Elevated / selected chips
    border: "#2B4940", // Subtle card outlines & dividers
    text: "#F5F5F0", // Warm ivory primary text & balances
    textSecondary: "#94A3A0", // Muted sage/slate secondary text
    primary: "#34D399", // Muted emerald
    primarySecondary: "#16A34A", // Secondary forest accent
    primaryPressed: "#2BB883",
    onPrimary: "#0F2D23", // Dark ink on primary emerald
    positive: "#34D399", // Income, positive returns
    negative: "#EF4444", // Losses and expenses
    warning: "#F59E0B", // Budget limits, caution
    info: "#3B82F6", // Links and comparison
    neutral: "#94A3A0", // Transfers and inactive
  },
  light: {
    background: "#FAF9F6", // Warm ivory canvas
    surface: "#FFFFFF", // Clean white cards
    surfaceElevated: "#F0EFEA", // Subtle elevated fills
    border: "#E2E0D8", // Muted card dividers
    text: "#17251F", // Dark ink tone primary text
    textSecondary: "#60706B", // Slate secondary labels
    primary: "#16A34A", // Forest emerald primary accent
    primarySecondary: "#34D399",
    primaryPressed: "#12823B",
    onPrimary: "#FFFFFF",
    positive: "#16A34A",
    negative: "#DC2626",
    warning: "#D97706",
    info: "#2563EB",
    neutral: "#788882",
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
  udhaar: { dark: "#94A3A0", light: "#60706B" },
  others: { dark: "#64748B", light: "#475569" },
  neutral: { dark: "#94A3A0", light: "#788882" },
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
  sm: 6,
  md: 10,
  lg: 14,
  xl: 16,
  card: 16,
  hero: 18,
  pill: 999,
} as const;
