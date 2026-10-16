import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { Transaction, CreateTransactionInput } from "./types";
import { adjustAccountBalance } from "@/features/accounts/api";

const LOCAL_TRANSACTIONS_STORAGE_KEY = "@zenny:local_transactions";

const SEED_TRANSACTIONS: Transaction[] = [
  {
    id: "seed-1",
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: "default-kotak",
    to_account_id: null,
    type: "expense",
    direction: "out",
    amount: 45000, // ₹450
    category_id: "food_dining",
    merchant: "Swiggy",
    note: "Lunch with team",
    occurred_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    status: "confirmed",
    sources: ["manual"],
    upi_ref: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "seed-2",
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: "default-kotak",
    to_account_id: null,
    type: "expense",
    direction: "out",
    amount: 120000, // ₹1,200
    category_id: "transport",
    merchant: "Shell Fuel Station",
    note: "Petrol refill",
    occurred_at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(), // Yesterday
    status: "confirmed",
    sources: ["manual"],
    upi_ref: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "seed-3",
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: "default-cash",
    to_account_id: null,
    type: "expense",
    direction: "out",
    amount: 6000, // ₹60
    category_id: "food_dining",
    merchant: "Chai Point",
    note: "Evening tea",
    occurred_at: new Date(Date.now() - 28 * 60 * 60 * 1000).toISOString(), // Yesterday
    status: "confirmed",
    sources: ["manual"],
    upi_ref: null,
    created_at: new Date().toISOString(),
  },
];

export const getLocalTransactions = async (): Promise<Transaction[]> => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_TRANSACTIONS_STORAGE_KEY);
    if (!raw) {
      await AsyncStorage.setItem(
        LOCAL_TRANSACTIONS_STORAGE_KEY,
        JSON.stringify(SEED_TRANSACTIONS)
      );
      return SEED_TRANSACTIONS;
    }
    return JSON.parse(raw);
  } catch {
    return SEED_TRANSACTIONS;
  }
};

export const saveLocalTransactions = async (
  transactions: Transaction[]
): Promise<void> => {
  await AsyncStorage.setItem(
    LOCAL_TRANSACTIONS_STORAGE_KEY,
    JSON.stringify(transactions)
  );
};

export const fetchTransactions = async (): Promise<Transaction[]> => {
  if (!isSupabaseConfigured) {
    const local = await getLocalTransactions();
    return local.sort(
      (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const local = await getLocalTransactions();
    return local.sort(
      (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
    );
  }

  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .order("occurred_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return getLocalTransactions();
  }

  const mapped: Transaction[] = data.map((t: any) => ({
    id: t.id,
    user_id: t.user_id,
    ledger_id: t.ledger_id,
    account_id: t.account_id,
    to_account_id: t.to_account_id,
    type: t.type,
    direction: t.direction,
    amount: Math.round(t.amount * 100), // convert rupees to paise
    category_id: t.category_id,
    merchant: t.merchant,
    note: t.note,
    occurred_at: t.occurred_at,
    status: t.status,
    sources: t.sources || ["manual"],
    upi_ref: t.upi_ref,
    created_at: t.created_at,
  }));

  await saveLocalTransactions(mapped);
  return mapped;
};

export const createTransaction = async (
  input: CreateTransactionInput
): Promise<Transaction> => {
  const local = await getLocalTransactions();
  const id = `tx-${Date.now()}`;
  const occurred_at = input.occurred_at || new Date().toISOString();

  let direction: "in" | "out" | null = null;
  let balanceDelta = 0;

  if (input.type === "expense") {
    direction = "out";
    balanceDelta = -input.amount;
  } else if (input.type === "income") {
    direction = "in";
    balanceDelta = input.amount;
  } else if (input.type === "transfer") {
    direction = "out";
    balanceDelta = -input.amount;
  } else if (input.type === "adjustment") {
    direction = input.amount >= 0 ? "in" : "out";
    balanceDelta = input.amount;
  }

  const newTx: Transaction = {
    id,
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: input.account_id,
    to_account_id: input.to_account_id || null,
    type: input.type,
    direction,
    amount: Math.abs(input.amount),
    category_id: input.category_id || null,
    merchant: input.merchant || null,
    note: input.note || null,
    occurred_at,
    status: "confirmed",
    sources: ["manual"],
    upi_ref: null,
    created_at: new Date().toISOString(),
  };

  // 1. Adjust primary account balance
  await adjustAccountBalance(input.account_id, balanceDelta);

  // 2. If transfer, also adjust target account balance
  if (input.type === "transfer" && input.to_account_id) {
    await adjustAccountBalance(input.to_account_id, input.amount);
  }

  // 3. Supabase insert if available
  if (isSupabaseConfigured) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await supabase.from("transactions").insert({
        ledger_id: "default-ledger",
        account_id: input.account_id,
        to_account_id: input.to_account_id || null,
        type: input.type,
        direction,
        amount: Math.abs(input.amount) / 100, // to rupees in DB
        category_id: input.category_id || null,
        merchant: input.merchant || null,
        note: input.note || null,
        occurred_at,
        status: "confirmed",
        sources: ["manual"],
      } as any);
    }
  }

  // 4. Update local transactions cache
  const updated = [newTx, ...local];
  await saveLocalTransactions(updated);
  return newTx;
};

export const deleteTransaction = async (id: string): Promise<void> => {
  const local = await getLocalTransactions();
  const tx = local.find((t) => t.id === id);

  if (!tx) return;

  // Revert balance change
  let revertDelta = 0;
  if (tx.type === "expense") {
    revertDelta = tx.amount; // Add back
  } else if (tx.type === "income") {
    revertDelta = -tx.amount; // Deduct back
  } else if (tx.type === "transfer") {
    revertDelta = tx.amount;
    if (tx.to_account_id) {
      await adjustAccountBalance(tx.to_account_id, -tx.amount);
    }
  } else if (tx.type === "adjustment") {
    revertDelta = tx.direction === "in" ? -tx.amount : tx.amount;
  }

  await adjustAccountBalance(tx.account_id, revertDelta);

  if (isSupabaseConfigured) {
    await supabase.from("transactions").delete().eq("id", id);
  }

  const updated = local.filter((t) => t.id !== id);
  await saveLocalTransactions(updated);
};

export const createPendingTransaction = async (input: {
  account_id: string;
  amount: number; // in paise
  merchant?: string | null;
  category_id?: string | null;
  sources: string[];
  upi_ref?: string | null;
  occurred_at?: string;
}): Promise<Transaction> => {
  const local = await getLocalTransactions();
  const id = `tx-pending-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const occurred_at = input.occurred_at || new Date().toISOString();

  const newTx: Transaction = {
    id,
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: input.account_id,
    to_account_id: null,
    type: "expense",
    direction: "out",
    amount: Math.abs(input.amount),
    category_id: input.category_id || null,
    merchant: input.merchant || null,
    note: null,
    occurred_at,
    status: "pending",
    sources: input.sources,
    upi_ref: input.upi_ref || null,
    created_at: new Date().toISOString(),
  };

  // Pending does NOT adjust balance yet!
  const updated = [newTx, ...local];
  await saveLocalTransactions(updated);
  return newTx;
};

export const updatePendingTransaction = async (
  id: string,
  patch: Partial<Pick<Transaction, "merchant" | "category_id" | "upi_ref" | "sources" | "occurred_at">>
): Promise<Transaction | null> => {
  const local = await getLocalTransactions();
  const idx = local.findIndex((t) => t.id === id);
  if (idx < 0) return null;

  const updatedTx: Transaction = {
    ...local[idx],
    ...patch,
  };
  local[idx] = updatedTx;
  await saveLocalTransactions(local);
  return updatedTx;
};

export const confirmPendingTransaction = async (
  id: string,
  categoryId?: string | null
): Promise<Transaction | null> => {
  const local = await getLocalTransactions();
  const idx = local.findIndex((t) => t.id === id);
  if (idx < 0) return null;

  const tx = local[idx];
  const finalCategory = categoryId !== undefined ? categoryId : tx.category_id;

  // Confirming deducts balance now
  await adjustAccountBalance(tx.account_id, -tx.amount);

  const confirmedTx: Transaction = {
    ...tx,
    status: "confirmed",
    category_id: finalCategory,
  };

  local[idx] = confirmedTx;
  await saveLocalTransactions(local);

  if (isSupabaseConfigured) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await supabase.from("transactions").upsert({
        id: confirmedTx.id,
        user_id: user.id,
        ledger_id: confirmedTx.ledger_id || "default-ledger",
        account_id: confirmedTx.account_id,
        to_account_id: null,
        type: confirmedTx.type,
        direction: confirmedTx.direction,
        amount: confirmedTx.amount / 100,
        category_id: confirmedTx.category_id,
        merchant: confirmedTx.merchant,
        occurred_at: confirmedTx.occurred_at,
        status: "confirmed",
        sources: confirmedTx.sources,
        upi_ref: confirmedTx.upi_ref,
      } as any);
    }
  }

  return confirmedTx;
};

export const dismissPendingTransaction = async (id: string): Promise<void> => {
  const local = await getLocalTransactions();
  // Simply remove without touching account balance
  const updated = local.filter((t) => t.id !== id);
  await saveLocalTransactions(updated);
};

