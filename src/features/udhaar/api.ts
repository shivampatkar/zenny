import AsyncStorage from "@react-native-async-storage/async-storage";
import { currentScope } from "@/features/ledgers/store";
import { supabase } from "@/lib/supabase";
import { CreateUdhaarInput, UdhaarEntry } from "./types";

const LOCAL_UDHAAR_STORAGE_KEY = "@zenny:local_udhaar_entries";

const DEFAULT_UDHAAR_ENTRIES: UdhaarEntry[] = [
  {
    id: "seed-udhaar-1",
    user_id: "local-user",
    friend_name: "Rahul",
    friend_phone: "9876543210",
    direction: "gave",
    amount: 45000, // ₹450
    entry_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    note: "Lunch split at Social",
    status: "open",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "seed-udhaar-2",
    user_id: "local-user",
    friend_name: "Amit",
    friend_phone: "9123456789",
    direction: "took",
    amount: 20000, // ₹200
    entry_date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    note: "Uber ride share",
    status: "open",
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "seed-udhaar-3",
    user_id: "local-user",
    friend_name: "Neha",
    friend_phone: "9811223344",
    direction: "gave",
    amount: 80000, // ₹800
    entry_date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    note: "Concert passes",
    status: "open",
    created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const getLocalUdhaarEntries = async (): Promise<UdhaarEntry[]> => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_UDHAAR_STORAGE_KEY);
    if (!raw) {
      await AsyncStorage.setItem(
        LOCAL_UDHAAR_STORAGE_KEY,
        JSON.stringify(DEFAULT_UDHAAR_ENTRIES)
      );
      return DEFAULT_UDHAAR_ENTRIES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_UDHAAR_ENTRIES;
  }
};

export const saveLocalUdhaarEntries = async (
  entries: UdhaarEntry[]
): Promise<void> => {
  await AsyncStorage.setItem(
    LOCAL_UDHAAR_STORAGE_KEY,
    JSON.stringify(entries)
  );
};

export const fetchUdhaarEntries = async (userId = currentScope().userId): Promise<UdhaarEntry[]> => {
  if (!userId) return getLocalUdhaarEntries();
  const { data } = await supabase.from("udhaar_entries").select("*").eq("user_id", userId)
    .order("entry_date", { ascending: false }).throwOnError();
  return data.map(row => ({ ...row, amount: Math.round(row.amount * 100), status: row.status === "settled" ? "settled" : "open" }));
};

export const createUdhaarEntry = async (
  input: CreateUdhaarInput
): Promise<UdhaarEntry> => {
  const newEntry: UdhaarEntry = {
    id: `udh-${Date.now()}`,
    user_id: "local-user",
    friend_name: input.friend_name.trim(),
    friend_phone: input.friend_phone?.trim() || null,
    direction: input.direction,
    amount: input.amount,
    entry_date: input.entry_date || new Date().toISOString(),
    note: input.note?.trim() || null,
    status: "open",
    created_at: new Date().toISOString(),
  };

  const { userId } = currentScope();
  if (userId) {
    const { data } = await supabase.from("udhaar_entries").insert({
      ...input, user_id: userId, amount: input.amount / 100, entry_date: newEntry.entry_date.slice(0, 10),
    }).select("id,created_at").single().throwOnError();
    return { ...newEntry, ...data, user_id: userId };
  }
  const local = await getLocalUdhaarEntries();
  const updated = [newEntry, ...local];
  await saveLocalUdhaarEntries(updated);

  return newEntry;
};

export const settleFriendUdhaar = async (friendName: string): Promise<void> => {
  const { userId } = currentScope();
  if (userId) {
    const rows = (await fetchUdhaarEntries(userId)).filter(r => r.friend_name.trim().toLowerCase() === friendName.trim().toLowerCase() && r.status === "open");
    if (rows.length) await supabase.from("udhaar_entries").update({ status: "settled" }).eq("user_id", userId)
      .in("id", rows.map(r => r.id)).throwOnError();
    return;
  }
  const targetKey = friendName.trim().toLowerCase();
  const local = await getLocalUdhaarEntries();

  const updated = local.map((entry) => {
    if (entry.friend_name.trim().toLowerCase() === targetKey && entry.status === "open") {
      return { ...entry, status: "settled" as const };
    }
    return entry;
  });

  await saveLocalUdhaarEntries(updated);

};

export const deleteUdhaarEntry = async (id: string): Promise<void> => {
  const { userId } = currentScope();
  if (userId) {
    await supabase.from("udhaar_entries").delete().eq("user_id", userId).eq("id", id).throwOnError();
    return;
  }
  const local = await getLocalUdhaarEntries();
  const updated = local.filter((e) => e.id !== id);
  await saveLocalUdhaarEntries(updated);

};
