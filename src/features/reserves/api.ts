import AsyncStorage from "@react-native-async-storage/async-storage";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { getMonthKey } from "./spendable";
import { CreateReserveInput, Reserve, ReservePayment } from "./types";

const LOCAL_RESERVES_KEY = "@zenny:local_reserves";
const LOCAL_RESERVE_PAYMENTS_KEY = "@zenny:local_reserve_payments";

const DEFAULT_RESERVES: Reserve[] = [
  {
    id: "default-emi-phone",
    user_id: "local-user",
    ledger_id: "default-ledger",
    kind: "emi",
    name: "Smartphone EMI",
    target_amount: null,
    saved_amount: 0,
    monthly_amount: 350000, // ₹3,500 in paise
    due_day: 5,
    target_date: null,
    active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "default-emergency-fund",
    user_id: "local-user",
    ledger_id: "default-ledger",
    kind: "emergency",
    name: "Emergency Fund",
    target_amount: 15000000, // ₹1,50,000
    saved_amount: 4500000, // ₹45,000
    monthly_amount: 500000, // ₹5,000 / month
    due_day: null,
    target_date: null,
    active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "default-goal-vacation",
    user_id: "local-user",
    ledger_id: "default-ledger",
    kind: "goal",
    name: "Vacation Fund",
    target_amount: 4000000, // ₹40,000
    saved_amount: 1200000, // ₹12,000
    monthly_amount: 400000, // ₹4,000
    due_day: null,
    target_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    active: true,
    created_at: new Date().toISOString(),
  },
];

export const getLocalReserves = async (): Promise<Reserve[]> => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_RESERVES_KEY);
    if (!raw) {
      await AsyncStorage.setItem(
        LOCAL_RESERVES_KEY,
        JSON.stringify(DEFAULT_RESERVES)
      );
      return DEFAULT_RESERVES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_RESERVES;
  }
};

export const saveLocalReserves = async (reserves: Reserve[]): Promise<void> => {
  await AsyncStorage.setItem(LOCAL_RESERVES_KEY, JSON.stringify(reserves));
};

export const getLocalReservePayments = async (): Promise<ReservePayment[]> => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_RESERVE_PAYMENTS_KEY);
    if (!raw) {
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const saveLocalReservePayments = async (
  payments: ReservePayment[]
): Promise<void> => {
  await AsyncStorage.setItem(
    LOCAL_RESERVE_PAYMENTS_KEY,
    JSON.stringify(payments)
  );
};

export const fetchReserves = async (): Promise<Reserve[]> => {
  if (!isSupabaseConfigured) {
    return getLocalReserves();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return getLocalReserves();
  }

  const { data, error } = await supabase
    .from("reserves")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return getLocalReserves();
  }

  return data as unknown as Reserve[];
};

export const createReserve = async (
  input: CreateReserveInput
): Promise<Reserve> => {
  const newReserve: Reserve = {
    id: `res-${Date.now()}`,
    user_id: "local-user",
    ledger_id: "default-ledger",
    kind: input.kind,
    name: input.name,
    target_amount: input.target_amount ?? null,
    saved_amount: input.saved_amount ?? 0,
    monthly_amount: input.monthly_amount ?? null,
    due_day: input.due_day ?? null,
    target_date: input.target_date ?? null,
    active: true,
    created_at: new Date().toISOString(),
  };

  if (!isSupabaseConfigured) {
    const local = await getLocalReserves();
    const updated = [newReserve, ...local];
    await saveLocalReserves(updated);
    return newReserve;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const local = await getLocalReserves();
    const updated = [newReserve, ...local];
    await saveLocalReserves(updated);
    return newReserve;
  }

  const { data, error } = await supabase
    .from("reserves")
    .insert({
      ledger_id: "default-ledger",
      kind: input.kind,
      name: input.name,
      target_amount: input.target_amount ?? null,
      saved_amount: input.saved_amount ?? 0,
      monthly_amount: input.monthly_amount ?? null,
      due_day: input.due_day ?? null,
      target_date: input.target_date ?? null,
      active: true,
    } as any)
    .select()
    .single();

  if (error || !data) {
    const local = await getLocalReserves();
    const updated = [newReserve, ...local];
    await saveLocalReserves(updated);
    return newReserve;
  }

  return data as unknown as Reserve;
};

export const updateReserve = async (
  id: string,
  updates: Partial<Reserve>
): Promise<Reserve> => {
  const local = await getLocalReserves();
  const index = local.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error("Reserve not found");
  }

  const updatedReserve = { ...local[index], ...updates };
  local[index] = updatedReserve;
  await saveLocalReserves(local);

  if (isSupabaseConfigured) {
    await (supabase.from("reserves") as any).update(updates).eq("id", id);
  }

  return updatedReserve;
};

export const deleteReserve = async (id: string): Promise<void> => {
  const local = await getLocalReserves();
  const filtered = local.filter((r) => r.id !== id);
  await saveLocalReserves(filtered);

  if (isSupabaseConfigured) {
    await supabase.from("reserves").delete().eq("id", id);
  }
};

export const fetchReservePayments = async (
  month?: string
): Promise<ReservePayment[]> => {
  const targetMonth = month ?? getMonthKey();

  if (!isSupabaseConfigured) {
    const payments = await getLocalReservePayments();
    return payments.filter((p) => p.month === targetMonth);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const payments = await getLocalReservePayments();
    return payments.filter((p) => p.month === targetMonth);
  }

  const { data, error } = await supabase
    .from("reserve_payments")
    .select("*")
    .eq("month", targetMonth);

  if (error || !data) {
    const payments = await getLocalReservePayments();
    return payments.filter((p) => p.month === targetMonth);
  }

  return data as unknown as ReservePayment[];
};

export const recordReservePayment = async (input: {
  reserve_id: string;
  amount: number;
  month?: string;
  transaction_id?: string | null;
}): Promise<ReservePayment> => {
  const targetMonth = input.month ?? getMonthKey();
  const payment: ReservePayment = {
    id: `pay-${Date.now()}`,
    user_id: "local-user",
    reserve_id: input.reserve_id,
    month: targetMonth,
    amount: input.amount,
    transaction_id: input.transaction_id ?? null,
    created_at: new Date().toISOString(),
  };

  const localPayments = await getLocalReservePayments();
  await saveLocalReservePayments([...localPayments, payment]);

  // Update saved_amount if this is a goal or emergency fund
  const localReserves = await getLocalReserves();
  const reserve = localReserves.find((r) => r.id === input.reserve_id);
  if (reserve && (reserve.kind === "goal" || reserve.kind === "emergency")) {
    await updateReserve(reserve.id, {
      saved_amount: reserve.saved_amount + input.amount,
    });
  }

  if (isSupabaseConfigured) {
    await supabase.from("reserve_payments").insert({
      reserve_id: input.reserve_id,
      month: targetMonth,
      amount: input.amount,
      transaction_id: input.transaction_id ?? null,
    } as any);
  }

  return payment;
};

export const markEmiPaidThisMonth = async (
  reserveId: string
): Promise<ReservePayment> => {
  const localReserves = await getLocalReserves();
  const reserve = localReserves.find((r) => r.id === reserveId);
  if (!reserve) {
    throw new Error("Reserve not found");
  }

  const currentMonth = getMonthKey();
  const existingPayments = await fetchReservePayments(currentMonth);
  const alreadyPaid = existingPayments
    .filter((p) => p.reserve_id === reserveId)
    .reduce((s, p) => s + p.amount, 0);

  const needed = Math.max(0, (reserve.monthly_amount ?? 0) - alreadyPaid);
  if (needed <= 0) {
    return existingPayments.find((p) => p.reserve_id === reserveId)!;
  }

  return recordReservePayment({
    reserve_id: reserveId,
    amount: needed,
    month: currentMonth,
  });
};
