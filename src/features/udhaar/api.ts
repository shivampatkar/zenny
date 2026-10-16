import AsyncStorage from "@react-native-async-storage/async-storage";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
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

export const fetchUdhaarEntries = async (): Promise<UdhaarEntry[]> => {
  if (!isSupabaseConfigured) {
    return getLocalUdhaarEntries();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return getLocalUdhaarEntries();
  }

  const { data, error } = await supabase
    .from("udhaar_entries")
    .select("*")
    .order("entry_date", { ascending: false });

  if (error || !data || data.length === 0) {
    return getLocalUdhaarEntries();
  }

  return data as unknown as UdhaarEntry[];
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

  const local = await getLocalUdhaarEntries();
  const updated = [newEntry, ...local];
  await saveLocalUdhaarEntries(updated);

  if (isSupabaseConfigured) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await supabase.from("udhaar_entries").insert({
        friend_name: newEntry.friend_name,
        friend_phone: newEntry.friend_phone,
        direction: newEntry.direction,
        amount: newEntry.amount,
        entry_date: newEntry.entry_date,
        note: newEntry.note,
        status: newEntry.status,
      } as any);
    }
  }

  return newEntry;
};

export const settleFriendUdhaar = async (friendName: string): Promise<void> => {
  const targetKey = friendName.trim().toLowerCase();
  const local = await getLocalUdhaarEntries();

  const updated = local.map((entry) => {
    if (entry.friend_name.trim().toLowerCase() === targetKey && entry.status === "open") {
      return { ...entry, status: "settled" as const };
    }
    return entry;
  });

  await saveLocalUdhaarEntries(updated);

  if (isSupabaseConfigured) {
    await (supabase.from("udhaar_entries") as any)
      .update({ status: "settled" })
      .ilike("friend_name", friendName.trim());
  }
};

export const deleteUdhaarEntry = async (id: string): Promise<void> => {
  const local = await getLocalUdhaarEntries();
  const updated = local.filter((e) => e.id !== id);
  await saveLocalUdhaarEntries(updated);

  if (isSupabaseConfigured) {
    await supabase.from("udhaar_entries").delete().eq("id", id);
  }
};
