import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { useTheme } from "@/theme";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { LogIn, ShieldAlert } from "lucide-react-native";

const SYMBOL_LIGHT = require("../../../assets/branding/logo/symbol-light.png");
const SYMBOL_DARK = require("../../../assets/branding/logo/symbol-dark.png");

export default function SignInScreen() {
  const { isDark, colors, fonts } = useTheme() as any;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg("Supabase is not configured yet. Add your URL and Key to .env file.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleDemoBypass = () => {
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.logoBadge, { backgroundColor: colors.balanceCard, borderColor: colors.border }]}>
            <Image
              source={isDark ? SYMBOL_DARK : SYMBOL_LIGHT}
              contentFit="contain"
              style={styles.logoImage}
              accessible={false}
            />
          </View>
          <Text style={[styles.appName, { color: colors.text, fontFamily: fonts?.extrabold || "System" }]}>
            zenny
          </Text>
          <Text style={[styles.tagline, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
            Know where your money goes. Know what is safe to spend.
          </Text>
        </View>

        {/* Supabase Status Banner */}
        {!isSupabaseConfigured && (
          <View style={[styles.banner, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <ShieldAlert size={20} color={colors.warning} />
            <View style={styles.bannerTextContainer}>
              <Text style={[styles.bannerTitle, { color: colors.text }]}>Supabase Not Connected</Text>
              <Text style={[styles.bannerDescription, { color: colors.textSecondary }]}>
                Add your Supabase URL & Publishable Key into the .env file.
              </Text>
            </View>
          </View>
        )}

        {/* Form */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontFamily: fonts?.bold || "System" }]}>
            Sign in to your account
          </Text>

          {errorMsg && (
            <View style={[styles.errorContainer, { backgroundColor: colors.surfaceElevated, borderColor: colors.negative }]}>
              <Text style={[styles.errorText, { color: colors.negative }]}>{errorMsg}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
              Email
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="you@example.com"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
              Password
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="••••••••"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 },
            ]}
            onPress={handleSignIn}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <View style={styles.buttonContent}>
                <LogIn size={20} color={colors.onPrimary} />
                <Text
                  style={[
                    styles.buttonText,
                    { color: colors.onPrimary, fontFamily: fonts?.bold || "System" },
                  ]}
                >
                  Sign In
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {!isSupabaseConfigured && (
            <TouchableOpacity
              style={[styles.demoButton, { borderColor: colors.border }]}
              onPress={handleDemoBypass}
              activeOpacity={0.7}
            >
              <Text style={[styles.demoButtonText, { color: colors.primary, fontFamily: fonts?.semibold || "System" }]}>
                Continue in Offline / Demo Mode →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoImage: {
    width: 40,
    height: 40,
  },
  appName: {
    fontSize: 36,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 14,
    textAlign: "center",
    maxWidth: 260,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
    gap: 12,
  },
  bannerTextContainer: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 2,
  },
  bannerDescription: {
    fontSize: 12,
  },
  card: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  errorContainer: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  button: {
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  buttonText: {
    fontSize: 15,
  },
  demoButton: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  demoButtonText: {
    fontSize: 14,
  },
});
