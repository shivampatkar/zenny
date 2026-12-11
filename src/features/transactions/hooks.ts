import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchTransactions,
  createTransaction,
  deleteTransaction,
} from "./api";
import { CreateTransactionInput, Transaction } from "./types";

import { useLedgerScope } from '@/features/ledgers/store';

export const TRANSACTIONS_QUERY_KEY = ["transactions"];

export const useTransactions = () => {
  const scope = useLedgerScope();
  return useQuery<Transaction[]>({
    queryKey: [...TRANSACTIONS_QUERY_KEY, scope],
    queryFn: () => fetchTransactions(scope),
  });
};

export const useCreateTransaction = () => {
  const scope = useLedgerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTransactionInput) => createTransaction(input, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
};

export const useDeleteTransaction = () => {
  const scope = useLedgerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
};
