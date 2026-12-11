import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLedgerScope } from "@/features/ledgers/store";
import { useAccounts } from "@/features/accounts/hooks";
import {
  createReserve,
  deleteReserve,
  fetchReservePayments,
  fetchReserves,
  markEmiPaidThisMonth,
  recordReservePayment,
  updateReserve,
} from "./api";
import {
  calculateSpendableSummary,
  getMonthKey,
} from "./spendable";
import { CreateReserveInput, Reserve, SpendableSummary } from "./types";

export const useReserves = () => {
  const scope = useLedgerScope();
  return useQuery<Reserve[]>({
    queryKey: ["reserves", scope],
    queryFn: () => fetchReserves(scope),
  });
};

export const useReservePayments = (month?: string) => {
  const scope = useLedgerScope();
  const targetMonth = month ?? getMonthKey();
  return useQuery({
    queryKey: ["reserve_payments", scope, targetMonth],
    queryFn: () => fetchReservePayments(targetMonth, scope),
  });
};

export const useSpendable = (): {
  summary: SpendableSummary | null;
  isError: boolean;
  isLoading: boolean;
  refetch: () => void;
} => {
  const { data: accounts, isLoading: accountsLoading, isError: accountsFailed, refetch: refetchAccounts } = useAccounts();
  const { data: reserves, isLoading: reservesLoading, isError: reservesFailed, refetch: refetchReserves } = useReserves();
  const { data: payments, isLoading: paymentsLoading, isError: paymentsFailed, refetch: refetchPayments } = useReservePayments();

  const isLoading = accountsLoading || reservesLoading || paymentsLoading;

  if (isLoading || !accounts || !reserves || !payments) {
    return {
      summary: null,
      isLoading,
      isError: accountsFailed || reservesFailed || paymentsFailed,
      refetch: () => {
        refetchAccounts();
        refetchReserves();
        refetchPayments();
      },
    };
  }

  const summary = calculateSpendableSummary({
    accounts,
    reserves,
    payments,
  });

  return {
    summary,
    isLoading: false,
    isError: false,
    refetch: () => {
      refetchAccounts();
      refetchReserves();
      refetchPayments();
    },
  };
};

export const useCreateReserve = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateReserveInput) => createReserve(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reserves"] });
      queryClient.invalidateQueries({ queryKey: ["reserve_payments"] });
    },
  });
};

export const useUpdateReserve = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Reserve> }) =>
      updateReserve(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reserves"] });
      queryClient.invalidateQueries({ queryKey: ["reserve_payments"] });
    },
  });
};

export const useDeleteReserve = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteReserve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reserves"] });
      queryClient.invalidateQueries({ queryKey: ["reserve_payments"] });
    },
  });
};

export const useRecordReservePayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      reserve_id: string;
      amount: number;
      month?: string;
      transaction_id?: string | null;
    }) => recordReservePayment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reserve_payments"] });
      queryClient.invalidateQueries({ queryKey: ["reserves"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
};

export const useMarkEmiPaid = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reserveId: string) => markEmiPaidThisMonth(reserveId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reserve_payments"] });
      queryClient.invalidateQueries({ queryKey: ["reserves"] });
    },
  });
};
