import { Category } from "@/features/categories/types";

export interface CategoryBudget {
  id: string;
  user_id: string;
  ledger_id: string;
  category_id: string;
  month: string; // Local calendar month "YYYY-MM"
  limit_amount: number; // Positive integer paise
  created_at: string;
  updated_at: string;
}

export interface UpsertCategoryBudgetInput {
  category_id: string;
  month: string; // "YYYY-MM"
  limit_amount: number; // Positive integer paise
}

export type BudgetThresholdState = "normal" | "approaching" | "at_limit" | "over";

export interface BudgetProgress {
  budget: CategoryBudget;
  category: Category;
  spentPaise: number;
  limitPaise: number;
  remainingPaise: number;
  overPaise: number;
  percentage: number;
  barWidthPct: number;
  state: BudgetThresholdState;
  headlineText: string;
  detailText: string;
  statusLabel: string | null;
}
