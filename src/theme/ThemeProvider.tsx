import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme as useSystemColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SystemUI from "expo-system-ui";
import { colors, ThemeColors, ColorScheme, spacing, radius, categoryColors, heroGradient } from "./tokens";
import { fonts } from "./fonts";

export type ThemeMode = "system" | "dark" | "light";

interface ThemeContextType {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  /** True once the saved theme preference has been read from storage. */
  isReady: boolean;
  colorScheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  fonts: typeof fonts;
  heroGradient: typeof heroGradient;
  spacing: typeof spacing;
  radius: typeof radius;
  categoryColors: typeof categoryColors;
}

const THEME_STORAGE_KEY = "@zenny:theme_mode";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useSystemColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === "dark" || saved === "light" || saved === "system") {
          setThemeModeState(saved);
        }
      })
      .catch(() => {
        // Storage failure: fall back to the system theme.
      })
      .finally(() => setIsReady(true));
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
  }, []);

  const activeColorScheme: ColorScheme =
    themeMode === "system" ? (systemColorScheme === "light" ? "light" : "dark") : themeMode;

  const activeColors = colors[activeColorScheme];

  // Keep the native root view in the theme colour so screen transitions never flash white/black.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(activeColors.background).catch(() => {
      // Non-critical: only affects the area behind screens during transitions.
    });
  }, [activeColors.background]);

  const value = useMemo<ThemeContextType>(
    () => ({
      themeMode,
      setThemeMode,
      isReady,
      colorScheme: activeColorScheme,
      isDark: activeColorScheme === "dark",
      colors: activeColors,
      fonts,
      heroGradient,
      spacing,
      radius,
      categoryColors,
    }),
    [themeMode, setThemeMode, isReady, activeColorScheme, activeColors]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
