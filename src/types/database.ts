export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      ledgers: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          name: string;
          kind: "self" | "other";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          kind: "self" | "other";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          kind?: "self" | "other";
          created_at?: string;
        };
      };
      accounts: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          ledger_id: string;
          name: string;
          type: "bank" | "cash" | "savings";
          last4: string | null;
          opening_balance: number;
          include_in_spendable: boolean;
          is_archived: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          ledger_id: string;
          name: string;
          type: "bank" | "cash" | "savings";
          last4?: string | null;
          opening_balance?: number;
          include_in_spendable?: boolean;
          is_archived?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          ledger_id?: string;
          name?: string;
          type?: "bank" | "cash" | "savings";
          last4?: string | null;
          opening_balance?: number;
          include_in_spendable?: boolean;
          is_archived?: boolean;
          created_at?: string;
        };
      };
      categories: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          parent_id: string | null;
          kind: "expense" | "income";
          name: string;
          color_key: string;
          icon: string;
          sort_order: number;
          is_archived: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          parent_id?: string | null;
          kind?: "expense" | "income";
          name: string;
          color_key?: string;
          icon?: string;
          sort_order?: number;
          is_archived?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          parent_id?: string | null;
          kind?: "expense" | "income";
          name?: string;
          color_key?: string;
          icon?: string;
          sort_order?: number;
          is_archived?: boolean;
          created_at?: string;
        };
      };
      transactions: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          ledger_id: string;
          account_id: string;
          to_account_id: string | null;
          type: "expense" | "income" | "transfer" | "investment" | "udhaar" | "adjustment";
          direction: "in" | "out" | null;
          amount: number;
          category_id: string | null;
          merchant: string | null;
          merchant_key: string | null;
          note: string | null;
          occurred_at: string;
          status: "pending" | "confirmed";
          sources: string[];
          upi_ref: string | null;
          udhaar_entry_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          ledger_id: string;
          account_id: string;
          to_account_id?: string | null;
          type: "expense" | "income" | "transfer" | "investment" | "udhaar" | "adjustment";
          direction?: "in" | "out" | null;
          amount: number;
          category_id?: string | null;
          merchant?: string | null;
          merchant_key?: string | null;
          note?: string | null;
          occurred_at?: string;
          status?: "pending" | "confirmed";
          sources?: string[];
          upi_ref?: string | null;
          udhaar_entry_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          ledger_id?: string;
          account_id?: string;
          to_account_id?: string | null;
          type?: "expense" | "income" | "transfer" | "investment" | "udhaar" | "adjustment";
          direction?: "in" | "out" | null;
          amount?: number;
          category_id?: string | null;
          merchant?: string | null;
          merchant_key?: string | null;
          note?: string | null;
          occurred_at?: string;
          status?: "pending" | "confirmed";
          sources?: string[];
          upi_ref?: string | null;
          udhaar_entry_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      merchant_rules: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          merchant_key: string;
          category_id: string;
          confirmations: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          merchant_key: string;
          category_id: string;
          confirmations?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          merchant_key?: string;
          category_id?: string;
          confirmations?: number;
          updated_at?: string;
        };
      };
      reserves: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          ledger_id: string;
          kind: "emi" | "goal" | "emergency";
          name: string;
          target_amount: number | null;
          saved_amount: number;
          monthly_amount: number | null;
          due_day: number | null;
          target_date: string | null;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          ledger_id: string;
          kind: "emi" | "goal" | "emergency";
          name: string;
          target_amount?: number | null;
          saved_amount?: number;
          monthly_amount?: number | null;
          due_day?: number | null;
          target_date?: string | null;
          active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          ledger_id?: string;
          kind?: "emi" | "goal" | "emergency";
          name?: string;
          target_amount?: number | null;
          saved_amount?: number;
          monthly_amount?: number | null;
          due_day?: number | null;
          target_date?: string | null;
          active?: boolean;
          created_at?: string;
        };
      };
      reserve_payments: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          reserve_id: string;
          month: string;
          amount: number;
          transaction_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          reserve_id: string;
          month: string;
          amount: number;
          transaction_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          reserve_id?: string;
          month?: string;
          amount?: number;
          transaction_id?: string | null;
          created_at?: string;
        };
      };
      udhaar_entries: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          friend_name: string;
          friend_phone: string | null;
          direction: "gave" | "took";
          amount: number;
          entry_date: string;
          note: string | null;
          status: "open" | "partial" | "settled";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          friend_name: string;
          friend_phone?: string | null;
          direction: "gave" | "took";
          amount: number;
          entry_date?: string;
          note?: string | null;
          status?: "open" | "partial" | "settled";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          friend_name?: string;
          friend_phone?: string | null;
          direction?: "gave" | "took";
          amount?: number;
          entry_date?: string;
          note?: string | null;
          status?: "open" | "partial" | "settled";
          created_at?: string;
        };
      };
      udhaar_settlements: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          entry_id: string;
          amount: number;
          settled_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          entry_id: string;
          amount: number;
          settled_on?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          entry_id?: string;
          amount?: number;
          settled_on?: string;
          created_at?: string;
        };
      };
      recurring_flags: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          merchant_key: string;
          typical_amount: number;
          interval_days: number;
          confirmed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          merchant_key: string;
          typical_amount: number;
          interval_days: number;
          confirmed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          merchant_key?: string;
          typical_amount?: number;
          interval_days?: number;
          confirmed?: boolean;
          created_at?: string;
        };
      };
      user_settings: {
        Relationships: [];
        Row: {
          user_id: string;
          invest_nudge_amount: number;
          ui_language: "hinglish" | "english";
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          invest_nudge_amount?: number;
          ui_language?: "hinglish" | "english";
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          invest_nudge_amount?: number;
          ui_language?: "hinglish" | "english";
          updated_at?: string;
        };
      };
      category_budgets: {
        Relationships: [];
        Row: {
          id: string;
          user_id: string;
          ledger_id: string;
          category_id: string;
          month: string;
          limit_amount: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          ledger_id: string;
          category_id: string;
          month: string;
          limit_amount: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          ledger_id?: string;
          category_id?: string;
          month?: string;
          limit_amount?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      account_balances: {
        Relationships: [];
        Row: {
          account_id: string;
          ledger_id: string;
          user_id: string;
          balance: number;
        };
      };
    };
    Functions: {
      seed_default_categories: {
        Args: { uid: string };
        Returns: void;
      };
    };
  };
}
