import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Account } from "@/features/accounts/types";
import type { CategoryBudget } from "@/features/budgets/types";
import type { Transaction } from "@/features/transactions/types";
import type { LedgerScope } from "./store";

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

interface LocalBook {
  accounts: Account[];
  transactions: Transaction[];
  budgets?: CategoryBudget[];
}
function key(scope: LedgerScope) {
  if (scope.userId) throw new Error("Cloud books must use the signed-in account.");
  return "@zenny:book:v1:" + scope.ledgerId;
}
export async function readBook(scope: LedgerScope): Promise<LocalBook> {
  const raw = await AsyncStorage.getItem(key(scope));
  if (raw) {
    const parsed = JSON.parse(raw) as LocalBook;
    return {
      accounts: parsed.accounts ?? [],
      transactions: parsed.transactions ?? [],
      budgets: parsed.budgets ?? [],
    };
  }
  if (scope.ledgerId !== "default-ledger") return { accounts: [], transactions: [], budgets: [] };
  const [oldAccounts, oldTransactions] = await Promise.all([
    AsyncStorage.getItem("@zenny:local_accounts"), AsyncStorage.getItem("@zenny:local_transactions"),
  ]);
  const accounts: Account[] = oldAccounts ? JSON.parse(oldAccounts) : DEFAULT_ACCOUNTS;
  const transactions: Transaction[] = oldTransactions ? JSON.parse(oldTransactions) : SEED_TRANSACTIONS;
  const localAccounts = accounts.filter(a => a.user_id === "local-user" && a.ledger_id === scope.ledgerId);
  return {
    accounts: localAccounts.map(a => ({ ...a })),
    transactions: transactions.filter(t => t.user_id === "local-user" && t.ledger_id === scope.ledgerId
      && localAccounts.some(a => a.id === t.account_id)).map(t => ({ ...t })),
    budgets: [],
  };
}
let writer: Promise<unknown> = Promise.resolve();
export function changeBook<T>(scope: LedgerScope, change: (book: LocalBook) => T): Promise<T> {
  const operation = writer.then(async () => {
    const book = await readBook(scope);
    const result = change(book);
    await AsyncStorage.setItem(key(scope), JSON.stringify(book));
    return result;
  });
  writer = operation.catch(() => {});
  return operation;
}
