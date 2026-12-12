import React, { useEffect } from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ThemeProvider, useTheme } from "@/theme";
import { Toast } from "@/components/Toast";
import { useSession } from "@/features/auth/useSession";
import { useLedgerStore } from "@/features/ledgers/store";
import { LockOverlay } from "@/features/security/LockOverlay";

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { loading, user } = useSession();
  if (loading) return null;
  return <BookNavigator key={user?.id ?? "local"} owner={user?.id ?? null} />;
}

function BookNavigator({ owner }: { owner: string | null }) {
  const { isDark, isReady, colors } = useTheme();

  const [loaded, setLoaded] = React.useState<string | null | undefined>(undefined);
  const [failed, setFailed] = React.useState(false);
  const [attempt, retry] = React.useReducer(n => n + 1, 0);
  useEffect(() => {
    let mounted = true;
    useLedgerStore.getState().load(owner).then(() => {
      if (mounted) setLoaded(owner);
    }).catch(() => { if (mounted) setFailed(true); });
    return () => { mounted = false; };
  }, [owner, attempt]);

  // Keep the splash up until the saved theme is known, so there is no light/dark flash on launch.
  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  if (loaded !== owner) {
    return (
      <>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View
          style={{
            flex: 1,
            backgroundColor: colors.background,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 24,
          }}
        >
          {failed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Couldn’t load your books. Tap to retry."
              onPress={() => {
                setFailed(false);
                retry();
              }}
              style={{
                paddingHorizontal: 18,
                paddingVertical: 14,
                borderRadius: 14,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: "600" }}>
                Couldn’t load your books. Tap to retry.
              </Text>
            </Pressable>
          ) : null}
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack key={owner ?? "local"}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: "fade",
          // Native-stack decides status bar icons per screen ("auto" follows the SYSTEM theme).
          // Set it from the in-app theme so Light/Dark chosen in Settings always wins.
          statusBarStyle: isDark ? "light" : "dark",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="settings" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="transactions" options={{ presentation: "card", animation: "slide_from_right" }} />
        <Stack.Screen name="transaction/[id]" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="balance-correction" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="spendable" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="reserves/index" options={{ presentation: "card", animation: "slide_from_right" }} />
        <Stack.Screen name="reserves/add" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="udhaar/add" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
      </Stack>
      <Toast />
      <LockOverlay />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (fontError) {
      // Fonts failed: the app still renders with the system font rather than blocking on the splash.
      console.warn("Font loading failed", fontError);
    }
  }, [fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
