import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { Account, CreateAccountInput } from "./types";
import { toPaise } from "@/lib/money";

const LOCAL_ACCOUNTS_STORAGE_KEY = "@zenny:local_accounts";

const DEFAULT_ACCOUNTS: Account[] = [
  {
    id: "default-cash",
    user_id: "local-user",
    ledger_id: "default-ledger",
    name: "Cash",
    type: "cash",
    last4: null,
    opening_balance: 500000, // ₹5,000 in paise
    balance: 500000,
    include_in_spendable: true,
    is_archived: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "default-kotak",
    user_id: "local-user",
    ledger_id: "default-ledger",
    name: "Kotak Bank",
    type: "bank",
    last4: "1234",
    opening_balance: 2500000, // ₹25,000 in paise
    balance: 2500000,
    include_in_spendable: true,
    is_archived: false,
    created_at: new Date().toISOString(),
  },
];

export const getLocalAccounts = async (): Promise<Account[]> => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ACCOUNTS_STORAGE_KEY);
    if (!raw) {
      await AsyncStorage.setItem(LOCAL_ACCOUNTS_STORAGE_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
      return DEFAULT_ACCOUNTS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_ACCOUNTS;
  }
};

export const saveLocalAccounts = async (accounts: Account[]): Promise<void> => {
  await AsyncStorage.setItem(LOCAL_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
};

export const fetchAccounts = async (): Promise<Account[]> => {
  if (!isSupabaseConfigured) {
    return getLocalAccounts();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return getLocalAccounts();
  }

  // Fetch accounts joined with the computed balances view
  const { data: accounts, error } = await supabase
    .from("accounts")
    .select("*, account_balances(balance)")
    .eq("is_archived", false)
    .order("created_at", { ascending: true });

  if (error || !accounts || accounts.length === 0) {
    return getLocalAccounts();
  }

  const mapped: Account[] = accounts.map((acc: any) => {
    const rawBalance = acc.account_balances?.[0]?.balance ?? acc.opening_balance;
    return {
      id: acc.id,
      user_id: acc.user_id,
      ledger_id: acc.ledger_id,
      name: acc.name,
      type: acc.type,
      last4: acc.last4,
      opening_balance: toPaise(acc.opening_balance),
      balance: toPaise(rawBalance),
      include_in_spendable: acc.include_in_spendable,
      is_archived: acc.is_archived,
      created_at: acc.created_at,
    };
  });

  // Keep local storage in sync
  await saveLocalAccounts(mapped);
  return mapped;
};

export const createAccount = async (input: CreateAccountInput): Promise<Account> => {
  const localAccounts = await getLocalAccounts();

  const newAccount: Account = {
    id: `acc-${Date.now()}`,
    user_id: "local-user",
    ledger_id: "default-ledger",
    name: input.name,
    type: input.type,
    last4: input.last4 || null,
    opening_balance: input.opening_balance,
    balance: input.opening_balance,
    include_in_spendable: input.include_in_spendable ?? true,
    is_archived: false,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: ledger } = (await supabase
        .from("ledgers")
        .select("id")
        .eq("kind", "self")
        .single()) as { data: { id: string } | null; error: any };

      if (ledger) {
        const { data: inserted, error } = (await supabase
          .from("accounts")
          .insert({
            ledger_id: ledger.id,
            name: input.name,
            type: input.type,
            last4: input.last4 || null,
            opening_balance: input.opening_balance / 100, // to rupees in DB
            include_in_spendable: input.include_in_spendable ?? true,
          } as any)
          .select()
          .single()) as { data: any; error: any };

        if (!error && inserted) {
          newAccount.id = inserted.id;
          newAccount.user_id = inserted.user_id;
          newAccount.ledger_id = inserted.ledger_id;
        }
      }
    }
  }

  const updated = [...localAccounts, newAccount];
  await saveLocalAccounts(updated);
  return newAccount;
};

export const adjustAccountBalance = async (accountId: string, deltaPaise: number): Promise<void> => {
  const accounts = await getLocalAccounts();
  const updated = accounts.map((acc) => {
    if (acc.id === accountId) {
      return { ...acc, balance: (acc.balance ?? acc.opening_balance) + deltaPaise };
    }
    return acc;
  });
  await saveLocalAccounts(updated);
};

export const setAccountBalance = async (accountId: string, newBalancePaise: number): Promise<void> => {
  const accounts = await getLocalAccounts();
  const updated = accounts.map((acc) => {
    if (acc.id === accountId) {
      return { ...acc, balance: newBalancePaise };
    }
    return acc;
  });
  await saveLocalAccounts(updated);
};

