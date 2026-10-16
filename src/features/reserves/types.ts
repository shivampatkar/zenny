export type ReserveKind = "emi" | "goal" | "emergency";

export interface Reserve {
  id: string;
  user_id: string;
  ledger_id: string;
  kind: ReserveKind;
  name: string;
  target_amount: number | null; // in paise
  saved_amount: number; // in paise
  monthly_amount: number | null; // in paise
  due_day: number | null; // 1 to 31
  target_date: string | null; // ISO string
  active: boolean;
  created_at: string;
}

export interface ReservePayment {
  id: string;
  user_id: string;
  reserve_id: string;
  month: string; // "YYYY-MM"
  amount: number; // in paise
  transaction_id: string | null;
  created_at: string;
}

export interface CreateReserveInput {
  kind: ReserveKind;
  name: string;
  target_amount?: number | null;
  saved_amount?: number;
  monthly_amount?: number | null;
  due_day?: number | null;
  target_date?: string | null;
}

export interface SpendableBreakdownItem {
  reserve: Reserve;
  monthly_hold: number; // in paise
  paid_this_month: number; // in paise
  remaining_hold: number; // in paise
  is_fully_paid: boolean;
}

export interface SpendableSummary {
  spendable: number; // in paise, can be negative if over-committed
  safe_today: number; // in paise, max(0, spendable / days_left)
  total_included_balance: number; // in paise
  total_reserved_hold: number; // in paise
  days_in_month: number;
  current_day: number;
  days_left: number;
  items: SpendableBreakdownItem[];
}
