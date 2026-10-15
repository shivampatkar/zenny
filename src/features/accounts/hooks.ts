import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAccounts, createAccount } from "./api";
import { CreateAccountInput, Account } from "./types";

export const ACCOUNTS_QUERY_KEY = ["accounts"];

export const useAccounts = () => {
  return useQuery<Account[]>({
    queryKey: ACCOUNTS_QUERY_KEY,
    queryFn: fetchAccounts,
    staleTime: 1000 * 60, // 1 minute
  });
};

export const useCreateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAccountInput) => createAccount(input),
    onSuccess: (newAccount) => {
      queryClient.setQueryData<Account[]>(ACCOUNTS_QUERY_KEY, (old = []) => [
        ...old,
        newAccount,
      ]);
      queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });
};
