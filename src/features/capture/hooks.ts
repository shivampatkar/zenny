import { useEffect, useState, useCallback } from "react";
import { AppState, AppStateStatus } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  fetchTransactions,
  confirmPendingTransaction,
  dismissPendingTransaction,
  updatePendingTransaction,
} from "@/features/transactions/api";
import { useLedgerScope } from "@/features/ledgers/store";
import { Transaction } from "@/features/transactions/types";
import { drainAndProcessCaptures } from "./pipeline";
import { learnMerchantRule } from "./merchantRules";
import { normalizeMerchantKey } from "./parsers/kotak";
import { NotificationCapture } from "modules/notification-capture";
import { PermissionStatus } from "./types";

const PENDING_QUERY_KEY = ["pending_transactions"];
const ALL_TRANSACTIONS_KEY = ["transactions"];
const ACCOUNTS_KEY = ["accounts"];

export function usePendingTransactions() {
  const queryClient = useQueryClient();

  const scope = useLedgerScope();
  const query = useQuery({
    queryKey: [...PENDING_QUERY_KEY, scope],
    queryFn: async () => {
      // Drain background queue first
      await drainAndProcessCaptures();
      const all = await fetchTransactions(scope);
      return all.filter((t) => t.status === "pending");
    },
    staleTime: 5000,
  });

  // Re-drain captures whenever app comes to foreground
  useEffect(() => {
    const handleAppStateChange = async (nextState: AppStateStatus) => {
      if (nextState === "active") {
        await drainAndProcessCaptures();
        queryClient.invalidateQueries({ queryKey: PENDING_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ALL_TRANSACTIONS_KEY });
        queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
      }
    };

    const sub = AppState.addEventListener("change", handleAppStateChange);
    return () => sub.remove();
  }, [queryClient]);

  const refreshAfterApprove = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: PENDING_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ALL_TRANSACTIONS_KEY });
    queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
  }, [queryClient]);

  const approveMutation = useMutation({
    mutationFn: async ({
      id,
      categoryId,
    }: {
      id: string;
      categoryId?: string | null;
      deferRefresh?: boolean;
    }) => {
      const tx = query.data?.find((t) => t.id === id);
      const confirmed = await confirmPendingTransaction(id, categoryId);

      // Learn merchant category rule for future transactions
      if (tx?.merchant && categoryId) {
        const key = normalizeMerchantKey(tx.merchant);
        if (key) {
          await learnMerchantRule(key, categoryId);
        }
      }
      return confirmed;
    },
    onSuccess: (_data, variables) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (!variables.deferRefresh) {
        refreshAfterApprove();
      }
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      await dismissPendingTransaction(id);
    },
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      queryClient.invalidateQueries({ queryKey: PENDING_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ALL_TRANSACTIONS_KEY });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, categoryId }: { id: string; categoryId: string }) => {
      return await updatePendingTransaction(id, { category_id: categoryId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PENDING_QUERY_KEY });
    },
  });

  const manualDrain = useCallback(async () => {
    await drainAndProcessCaptures();
    queryClient.invalidateQueries({ queryKey: PENDING_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ALL_TRANSACTIONS_KEY });
    queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
  }, [queryClient]);

  return {
    pendingTransactions: (query.data as Transaction[]) || [],
    pendingCount: query.data?.length || 0,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    refetch: manualDrain,
    approvePending: approveMutation.mutateAsync,
    refreshAfterApprove,
    isApproving: approveMutation.isPending,
    dismissPending: dismissMutation.mutateAsync,
    isDismissing: dismissMutation.isPending,
    updateCategory: updateCategoryMutation.mutateAsync,
  };
}

export function usePendingCount() {
  const scope = useLedgerScope();
  const { data } = useQuery({
    queryKey: [...PENDING_QUERY_KEY, scope],
    queryFn: async () => {
      const all = await fetchTransactions(scope);
      return all.filter((t) => t.status === "pending");
    },
    staleTime: 5000,
  });

  return data?.length || 0;
}

export function useCapturePermissions() {
  const [status, setStatus] = useState<PermissionStatus>(() =>
    NotificationCapture.getPermissionStatus()
  );

  const refresh = useCallback(() => {
    setStatus(NotificationCapture.getPermissionStatus());
  }, []);

  const openListenerSettings = useCallback(() => {
    NotificationCapture.openNotificationListenerSettings();
  }, []);

  const requestBatteryExemption = useCallback(() => {
    NotificationCapture.requestIgnoreBatteryOptimizations();
  }, []);

  return {
    status,
    refresh,
    openListenerSettings,
    requestBatteryExemption,
  };
}
