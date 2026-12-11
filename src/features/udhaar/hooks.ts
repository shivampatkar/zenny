import { useLedgerScope } from "@/features/ledgers/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createUdhaarEntry,
  deleteUdhaarEntry,
  fetchUdhaarEntries,
  settleFriendUdhaar,
} from "./api";
import { CreateUdhaarInput, UdhaarEntry, UdhaarOverview } from "./types";
import { computeUdhaarOverview } from "./utils";

export const useUdhaarEntries = () => {
  const { userId } = useLedgerScope();
  return useQuery<UdhaarEntry[]>({
    queryKey: ["udhaar", userId],
    queryFn: () => fetchUdhaarEntries(userId),
  });
};

export const useUdhaarOverview = (): {
  overview: UdhaarOverview | null;
  isLoading: boolean;
  refetch: () => void;
} => {
  const { data: entries, isLoading, refetch } = useUdhaarEntries();

  if (isLoading || !entries) {
    return {
      overview: null,
      isLoading,
      refetch,
    };
  }

  return {
    overview: computeUdhaarOverview(entries),
    isLoading: false,
    refetch,
  };
};

export const useCreateUdhaarEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUdhaarInput) => createUdhaarEntry(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["udhaar"] });
    },
  });
};

export const useSettleFriendUdhaar = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (friendName: string) => settleFriendUdhaar(friendName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["udhaar"] });
    },
  });
};

export const useDeleteUdhaarEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteUdhaarEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["udhaar"] });
    },
  });
};
