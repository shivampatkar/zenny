import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@zenny:upi_settings";

export interface UpiSettingsState {
  upiId: string;
  payeeName: string;
  autoPromptWhatsApp: boolean;
  setUpiId: (upiId: string) => void;
  setPayeeName: (name: string) => void;
  setAutoPromptWhatsApp: (enabled: boolean) => void;
  loadSettings: () => Promise<void>;
}

export const useUpiSettings = create<UpiSettingsState>((set, get) => ({
  upiId: "kotak811@upi",
  payeeName: "Shivam Patkar",
  autoPromptWhatsApp: true,

  setUpiId: (upiId: string) => {
    const trimmed = upiId.trim();
    set({ upiId: trimmed });
    const current = get();
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        upiId: trimmed,
        payeeName: current.payeeName,
        autoPromptWhatsApp: current.autoPromptWhatsApp,
      })
    );
  },

  setPayeeName: (payeeName: string) => {
    const trimmed = payeeName.trim();
    set({ payeeName: trimmed });
    const current = get();
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        upiId: current.upiId,
        payeeName: trimmed,
        autoPromptWhatsApp: current.autoPromptWhatsApp,
      })
    );
  },

  setAutoPromptWhatsApp: (enabled: boolean) => {
    set({ autoPromptWhatsApp: enabled });
    const current = get();
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        upiId: current.upiId,
        payeeName: current.payeeName,
        autoPromptWhatsApp: enabled,
      })
    );
  },

  loadSettings: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          upiId: parsed.upiId ?? "kotak811@upi",
          payeeName: parsed.payeeName ?? "Shivam Patkar",
          autoPromptWhatsApp: parsed.autoPromptWhatsApp ?? true,
        });
      }
    } catch {
      // Keep defaults on read error
    }
  },
}));

// Auto-hydrate on import
useUpiSettings.getState().loadSettings();
