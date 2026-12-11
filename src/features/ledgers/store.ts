import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export interface Ledger { id: string; name: string; kind: "self" | "other" }
export interface LedgerScope { userId: string | null; ledgerId: string }
const defaults: Ledger[] = [
  { id: "default-ledger", name: "My money", kind: "self" },
  { id: "ledger-family", name: "Dad's Expenses", kind: "other" },
];
const storageKey = (userId: string | null) => "@zenny:ledgers_state" + (userId ? ":" + userId : "");
interface LedgerState {
  scope: LedgerScope;
  ledgers: Ledger[];
  load: (userId: string | null) => Promise<void>;
  select: (id: string) => Promise<void>;
  add: (name: string) => Promise<void>;
}
let generation = 0;
export const useLedgerStore = create<LedgerState>((set, get) => ({
  scope: { userId: null, ledgerId: defaults[0].id },
  ledgers: defaults,
  load: async (userId) => {
    const version = ++generation;
    const raw = await AsyncStorage.getItem(storageKey(userId));
    const saved = raw ? JSON.parse(raw) : {};
    let ledgers: Ledger[] = saved.ledgers?.length ? saved.ledgers : defaults;
    if (userId) {
      const { data } = await supabase.from("ledgers").select("id,name,kind")
        .eq("user_id", userId).order("created_at").throwOnError();
      if (!data.length) throw new Error("No books found for this account.");
      ledgers = data;
    }
    const ledger = ledgers.find(l => l.id === saved.activeLedgerId) ?? ledgers[0];
    if (version === generation) set({ ledgers, scope: { userId, ledgerId: ledger.id } });
  },
  select: async (id) => {
    const { ledgers, scope } = get();
    if (!ledgers.some(l => l.id === id)) throw new Error("Book unavailable.");
    await AsyncStorage.setItem(storageKey(scope.userId), JSON.stringify({ activeLedgerId: id, ledgers }));
    if (get().scope.userId === scope.userId) set({ scope: { ...scope, ledgerId: id } });
  },
  add: async (name) => {
    const { scope } = get();
    const label = name.trim();
    if (!label) throw new Error("Enter a book name.");
    let book: Ledger = { id: "ledger-" + Date.now(), name: label, kind: "other" };
    if (scope.userId) {
      const { data } = await supabase.from("ledgers").insert({ name: label, kind: "other", user_id: scope.userId })
        .select("id,name,kind").single().throwOnError();
      book = data;
    }
    if (get().scope.userId !== scope.userId) return;
    set({ ledgers: [...get().ledgers, book] });
    await get().select(book.id);
  },
}));
export const currentScope = () => useLedgerStore.getState().scope;
export const useLedgerScope = () => useLedgerStore(state => state.scope);
