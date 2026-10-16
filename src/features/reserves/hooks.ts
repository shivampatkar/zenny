import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
  return useQuery<Reserve[]>({
    queryKey: ["reserves"],
    queryFn: fetchReserves,
  });
};

export const useReservePayments = (month?: string) => {
  const targetMonth = month ?? getMonthKey();
  return useQuery({
    queryKey: ["reserve_payments", targetMonth],
    queryFn: () => fetchReservePayments(targetMonth),
  });
};

export const useSpendable = (): {
  summary: SpendableSummary | null;
  isLoading: boolean;
  refetch: () => void;
} => {
  const { data: accounts, isLoading: accountsLoading, refetch: refetchAccounts } = useAccounts();
  const { data: reserves, isLoading: reservesLoading, refetch: refetchReserves } = useReserves();
  const { data: payments, isLoading: paymentsLoading, refetch: refetchPayments } = useReservePayments();

  const isLoading = accountsLoading || reservesLoading || paymentsLoading;

  if (isLoading || !accounts || !reserves || !payments) {
    return {
      summary: null,
      isLoading: true,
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
