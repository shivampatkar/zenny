import AsyncStorage from "@react-native-async-storage/async-storage";
import { currentScope } from "@/features/ledgers/store";
import { supabase } from "@/lib/supabase";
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

const localKey = (base: string, ledgerId: string) => ledgerId === "default-ledger" ? base : base + ":" + ledgerId;
function fromCloud(row: Reserve): Reserve {
  return { ...row, saved_amount: Math.round(row.saved_amount * 100),
    monthly_amount: row.monthly_amount === null ? null : Math.round(row.monthly_amount * 100),
    target_amount: row.target_amount === null ? null : Math.round(row.target_amount * 100) };
}
export async function fetchReserves(scope = currentScope()): Promise<Reserve[]> {
  if (scope.userId) {
    const { data } = await supabase.from("reserves").select("*").eq("user_id", scope.userId)
      .eq("ledger_id", scope.ledgerId).order("created_at", { ascending: false }).throwOnError();
    return data.map(fromCloud);
  }
  const raw = await AsyncStorage.getItem(localKey(LOCAL_RESERVES_KEY, scope.ledgerId));
  const rows: Reserve[] = raw ? JSON.parse(raw) : scope.ledgerId === "default-ledger" ? DEFAULT_RESERVES : [];
  return rows.filter(r => r.user_id === "local-user" && r.ledger_id === scope.ledgerId);
}

export async function createReserve(input: CreateReserveInput, scope = currentScope()): Promise<Reserve> {
  const reserve = {
    ...input, ledger_id: scope.ledgerId, active: true, target_amount: input.target_amount ?? null,
    monthly_amount: input.monthly_amount ?? null, saved_amount: input.saved_amount ?? 0,
    due_day: input.due_day ?? null, target_date: input.target_date ?? null,
  };
  if (scope.userId) {
    const { data } = await supabase.from("reserves").insert({ ...reserve, user_id: scope.userId,
      saved_amount: reserve.saved_amount / 100, monthly_amount: reserve.monthly_amount === null ? null : reserve.monthly_amount / 100,
      target_amount: reserve.target_amount === null ? null : reserve.target_amount / 100,
    }).select("*").single().throwOnError();
    return fromCloud(data);
  }
  const row = { ...reserve, user_id: "local-user", id: "res-" + Date.now(), created_at: new Date().toISOString() };
  const rows = await fetchReserves(scope);
  await AsyncStorage.setItem(localKey(LOCAL_RESERVES_KEY, scope.ledgerId), JSON.stringify([row, ...rows]));
  return row;
}
export async function updateReserve(id: string, updates: Partial<Reserve>, scope = currentScope()) {
  if (scope.userId) {
    const values = { ...updates };
    for (const key of ["saved_amount", "monthly_amount", "target_amount"] as const) {
      if (values[key] != null) values[key] = values[key]! / 100;
    }
    const { data } = await supabase.from("reserves").update(values).eq("id", id)
      .eq("ledger_id", scope.ledgerId).eq("user_id", scope.userId).select("*").single().throwOnError();
    return fromCloud(data);
  }
  const rows = await fetchReserves(scope);
  const row = rows.find(r => r.id === id);
  if (!row) throw new Error("Reserve unavailable.");
  Object.assign(row, updates);
  await AsyncStorage.setItem(localKey(LOCAL_RESERVES_KEY, scope.ledgerId), JSON.stringify(rows));
  return row;
}
export async function deleteReserve(id: string, scope = currentScope()) {
  if (scope.userId) {
    await supabase.from("reserves").delete().eq("id", id).eq("ledger_id", scope.ledgerId)
      .eq("user_id", scope.userId).select("id").single().throwOnError();
    return;
  }
  const rows = await fetchReserves(scope);
  await AsyncStorage.setItem(localKey(LOCAL_RESERVES_KEY, scope.ledgerId), JSON.stringify(rows.filter(r => r.id !== id)));
}
export async function fetchReservePayments(month = getMonthKey(), scope = currentScope()): Promise<ReservePayment[]> {
  if (scope.userId) {
    const ids = (await fetchReserves(scope)).map(r => r.id);
    if (!ids.length) return [];
    const { data } = await supabase.from("reserve_payments").select("*").eq("user_id", scope.userId)
      .in("reserve_id", ids).eq("month", month + "-01").throwOnError();
    return data.map(p => ({ ...p, month, amount: Math.round(p.amount * 100) }));
  }
  const rows: ReservePayment[] = JSON.parse(await AsyncStorage.getItem(localKey(LOCAL_RESERVE_PAYMENTS_KEY, scope.ledgerId)) ?? "[]");
  return rows.filter(p => p.month === month && p.user_id === "local-user");
}
export async function recordReservePayment(input: { reserve_id: string; amount: number; month?: string; transaction_id?: string | null }, scope = currentScope()): Promise<ReservePayment> {
  const month = input.month ?? getMonthKey();
  const reserve = (await fetchReserves(scope)).find(r => r.id === input.reserve_id);
  if (!reserve) throw new Error("Reserve unavailable.");
  if (scope.userId) {
    const { data } = await supabase.from("reserve_payments").insert({ ...input, user_id: scope.userId,
      amount: input.amount / 100, month: month + "-01" }).select("*").single().throwOnError();
    return { ...data, month, amount: Math.round(data.amount * 100) };
  }
  const payment = { ...input, month, user_id: "local-user", id: "pay-" + Date.now(), created_at: new Date().toISOString(), transaction_id: input.transaction_id ?? null };
  const key = localKey(LOCAL_RESERVE_PAYMENTS_KEY, scope.ledgerId);
  const rows = JSON.parse(await AsyncStorage.getItem(key) ?? "[]");
  await AsyncStorage.setItem(key, JSON.stringify([...rows, payment]));
  if (reserve.kind !== "emi") await updateReserve(reserve.id, { saved_amount: reserve.saved_amount + input.amount }, scope);
  return payment;
}
export const markEmiPaidThisMonth = async (
  reserveId: string
): Promise<ReservePayment> => {
  const scope = currentScope();
  const localReserves = await fetchReserves(scope);
  const reserve = localReserves.find((r) => r.id === reserveId);
  if (!reserve) {
    throw new Error("Reserve not found");
  }

  const currentMonth = getMonthKey();
  const existingPayments = await fetchReservePayments(currentMonth, scope);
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
  }, scope);
};
