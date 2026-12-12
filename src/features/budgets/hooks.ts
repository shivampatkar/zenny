import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLedgerScope } from "@/features/ledgers/store";
import { getMonthKey } from "@/features/reserves/spendable";
import {
  deleteCategoryBudget,
  fetchCategoryBudgets,
  upsertCategoryBudget,
} from "./api";
import { CategoryBudget, UpsertCategoryBudgetInput } from "./types";

export const CATEGORY_BUDGETS_QUERY_KEY = ["category_budgets"];

export function useCategoryBudgets(month: string = getMonthKey()) {
  const scope = useLedgerScope();
  return useQuery<CategoryBudget[]>({
    queryKey: [...CATEGORY_BUDGETS_QUERY_KEY, scope, month],
    queryFn: () => fetchCategoryBudgets(month, scope),
  });
}

export function useUpsertCategoryBudget() {
  const scope = useLedgerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpsertCategoryBudgetInput) => upsertCategoryBudget(input, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATEGORY_BUDGETS_QUERY_KEY });
    },
  });
}

export function useDeleteCategoryBudget() {
  const scope = useLedgerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteCategoryBudget(id, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATEGORY_BUDGETS_QUERY_KEY });
    },
  });
}
