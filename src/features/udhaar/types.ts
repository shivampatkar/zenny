export type UdhaarDirection = "gave" | "took";
export type UdhaarStatus = "open" | "settled";

export interface UdhaarEntry {
  id: string;
  user_id: string;
  friend_name: string;
  friend_phone: string | null;
  direction: UdhaarDirection; // "gave" = user gave money (friend owes user), "took" = user borrowed money (user owes friend)
  amount: number; // in paise
  entry_date: string; // ISO date
  note: string | null;
  status: UdhaarStatus;
  created_at: string;
}

export interface CreateUdhaarInput {
  friend_name: string;
  friend_phone?: string | null;
  direction: UdhaarDirection;
  amount: number; // in paise
  note?: string | null;
  entry_date?: string;
}

export interface FriendSummary {
  friend_name: string;
  friend_phone: string | null;
  net_balance: number; // in paise: positive = friend owes you, negative = you owe friend
  total_lent: number; // in paise
  total_borrowed: number; // in paise
  open_entries_count: number;
  entries: UdhaarEntry[];
}

export interface UdhaarOverview {
  total_receivable: number; // in paise (you are owed)
  total_payable: number; // in paise (you owe)
  net_position: number; // in paise (total_receivable - total_payable)
  friends: FriendSummary[];
}
