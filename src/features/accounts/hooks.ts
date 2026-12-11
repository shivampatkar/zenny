import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAccounts, createAccount } from "./api";
import { CreateAccountInput, Account } from "./types";

import { useLedgerScope } from "@/features/ledgers/store";

export const ACCOUNTS_QUERY_KEY = ["accounts"];

export const useAccounts = () => {
  const scope = useLedgerScope();
  return useQuery<Account[]>({
    queryKey: [...ACCOUNTS_QUERY_KEY, scope],
    queryFn: () => fetchAccounts(scope),
    staleTime: 1000 * 60, // 1 minute
  });
};

export const useCreateAccount = () => {
  const scope = useLedgerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAccountInput) => createAccount(input, scope),
    onSuccess: (newAccount) => {
      queryClient.setQueryData<Account[]>([...ACCOUNTS_QUERY_KEY, scope], (old = []) => [
        ...old,
        newAccount,
      ]);
      queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });
};
