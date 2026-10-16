export type TransactionType =
  | "expense"
  | "income"
  | "transfer"
  | "investment"
  | "udhaar"
  | "adjustment";

export interface Transaction {
  id: string;
  user_id?: string;
  ledger_id?: string;
  account_id: string;
  to_account_id?: string | null;
  type: TransactionType;
  direction?: "in" | "out" | null;
  amount: number; // In integer paise
  category_id?: string | null;
  merchant?: string | null;
  note?: string | null;
  occurred_at: string; // ISO date string
  status: "pending" | "confirmed";
  sources: string[];
  upi_ref?: string | null;
  created_at: string;
}

export interface CreateTransactionInput {
  account_id: string;
  to_account_id?: string | null;
  type: TransactionType;
  amount: number; // In integer paise
  category_id?: string | null;
  merchant?: string | null;
  note?: string | null;
  occurred_at?: string;
}

export interface DateGroupedTransactions {
  dateLabel: string;
  dateKey: string;
  transactions: Transaction[];
}
