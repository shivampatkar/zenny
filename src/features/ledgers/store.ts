import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Ledger {
  id: string;
  name: string;
  kind: "self" | "other";
}

const DEFAULT_LEDGERS: Ledger[] = [
  { id: "default-ledger", name: "My money", kind: "self" },
  { id: "ledger-family", name: "Dad's Expenses", kind: "other" },
];

const STORAGE_KEY = "@zenny:ledgers_state";

interface LedgerState {
  activeLedgerId: string;
  ledgers: Ledger[];
  setActiveLedgerId: (id: string) => void;
  addLedger: (name: string, kind?: "self" | "other") => void;
  loadLedgers: () => Promise<void>;
}

export const useLedgerStore = create<LedgerState>((set, get) => ({
  activeLedgerId: "default-ledger",
  ledgers: DEFAULT_LEDGERS,

  setActiveLedgerId: (id: string) => {
    set({ activeLedgerId: id });
    const current = get();
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activeLedgerId: id,
        ledgers: current.ledgers,
      })
    );
  },

  addLedger: (name: string, kind: "self" | "other" = "other") => {
    const newLedger: Ledger = {
      id: `ledger-${Date.now()}`,
      name: name.trim(),
      kind,
    };
    const updated = [...get().ledgers, newLedger];
    set({ ledgers: updated, activeLedgerId: newLedger.id });
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activeLedgerId: newLedger.id,
        ledgers: updated,
      })
    );
  },

  loadLedgers: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          activeLedgerId: parsed.activeLedgerId || "default-ledger",
          ledgers: parsed.ledgers || DEFAULT_LEDGERS,
        });
      }
    } catch {
      // Fallback to default
    }
  },
}));
