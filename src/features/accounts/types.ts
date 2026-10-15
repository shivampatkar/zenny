export type AccountType = "bank" | "cash" | "savings";

export interface Account {
  id: string;
  user_id: string;
  ledger_id: string;
  name: string;
  type: AccountType;
  last4: string | null;
  opening_balance: number;
  balance: number;
  include_in_spendable: boolean;
  is_archived: boolean;
  created_at: string;
}

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  last4?: string | null;
  opening_balance: number;
  include_in_spendable?: boolean;
}

export interface BankPreset {
  id: string;
  name: string;
  shortName: string;
  type: AccountType;
  color: string;
  defaultSpendable: boolean;
}

export const BANK_PRESETS: BankPreset[] = [
  {
    id: "hdfc",
    name: "HDFC Bank",
    shortName: "HDFC",
    type: "bank",
    color: "#004C8F",
    defaultSpendable: true,
  },
  {
    id: "sbi",
    name: "State Bank of India",
    shortName: "SBI",
    type: "bank",
    color: "#280071",
    defaultSpendable: true,
  },
  {
    id: "icici",
    name: "ICICI Bank",
    shortName: "ICICI",
    type: "bank",
    color: "#F37021",
    defaultSpendable: true,
  },
  {
    id: "axis",
    name: "Axis Bank",
    shortName: "Axis",
    type: "bank",
    color: "#97144D",
    defaultSpendable: true,
  },
  {
    id: "kotak",
    name: "Kotak Mahindra Bank",
    shortName: "Kotak",
    type: "bank",
    color: "#ED1C24",
    defaultSpendable: true,
  },
  {
    id: "cash",
    name: "Cash in Hand",
    shortName: "Cash",
    type: "cash",
    color: "#22C58B",
    defaultSpendable: true,
  },
  {
    id: "custom",
    name: "Other Bank / Card",
    shortName: "Custom",
    type: "bank",
    color: "#60A5FA",
    defaultSpendable: true,
  },
];
