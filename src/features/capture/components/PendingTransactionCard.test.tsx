/* eslint-disable @typescript-eslint/no-require-imports */
import React from "react";
import { expect, it, jest } from "@jest/globals";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { PendingTransactionCard } from "./PendingTransactionCard";
import { Transaction } from "@/features/transactions/types";

jest.mock("@/theme", () => ({
  useTheme: () => ({
    colors: {
      surface: "#FFF",
      surfaceElevated: "#EEE",
      border: "#DDD",
      text: "#111",
      textSecondary: "#666",
      primary: "#514191",
      onPrimary: "#FFF",
      positive: "#15803D",
      negative: "#DC2626",
    },
    fonts: {
      regular: "System",
      medium: "System",
      semibold: "System",
      bold: "System",
      extrabold: "System",
    },
  }),
}));

jest.mock("@/features/categories/hooks", () => ({
  useCategories: () => [
    { id: "food_dining", name: "Food & Dining", type: "expense", icon: "Utensils", color: "#F97316", is_default: true },
  ],
}));

jest.mock("@/features/categories/components/CategoryIcon", () => ({
  CategoryIcon: () => null,
}));

jest.mock("lucide-react-native", () => ({
  Bell: () => null,
  Check: () => null,
  ChevronRight: () => null,
  Landmark: () => null,
  MessageSquare: () => null,
  RotateCcw: () => null,
  Sparkles: () => null,
  Tag: () => null,
  X: () => null,
}));

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Medium: "medium" },
  NotificationFeedbackType: { Error: "error", Success: "success" },
}));

jest.mock("react-native-gesture-handler/ReanimatedSwipeable", () => {
  const ReactActual = require("react") as typeof React;
  return ReactActual.forwardRef(function MockSwipeable(
    props: { children?: React.ReactNode },
    _ref: React.ForwardedRef<unknown>
  ) {
    return ReactActual.createElement("Swipeable", props, props.children);
  });
});

jest.mock("react-native-reanimated", () => {
  const ReactActual = require("react") as typeof React;
  return {
    __esModule: true,
    default: {
      View: (props: { children?: React.ReactNode }) =>
        ReactActual.createElement("AnimatedView", props, props.children),
    },
    Easing: { out: () => () => 0, cubic: () => 0 },
    useSharedValue: (v: number) => ({ get: () => v, set: () => {} }),
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => true,
    withTiming: (v: number, _cfg?: unknown, cb?: (finished: boolean) => void) => {
      if (cb) cb(true);
      return v;
    },
    runOnJS: <T extends (...args: never[]) => unknown>(fn: T) => fn,
  };
});

const pendingTx: Transaction = {
  id: "pend-1",
  user_id: "u1",
  ledger_id: "default-ledger",
  account_id: "acc-1",
  to_account_id: null,
  type: "expense",
  direction: "out",
  amount: 35000,
  category_id: "food_dining",
  merchant: "Blue Tokai",
  note: null,
  occurred_at: "2026-12-12T10:00:00.000Z",
  status: "pending",
  sources: ["sms"],
  upi_ref: "123456",
  created_at: "2026-12-12T10:00:00.000Z",
};

it.each(["right", "left"] as const)("maps the SDK 58 %s swipe to its visible action", async direction => {
  const onApprove = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const onDismiss = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(<PendingTransactionCard transaction={pendingTx} onApprove={onApprove}
      onDismiss={onDismiss} onPickCategory={jest.fn()} />);
  });
  await act(async () => {
    tree.root.findAll(n => typeof n.props.onSwipeableOpen === "function")[0].props.onSwipeableOpen(direction);
  });
  expect(onApprove).toHaveBeenCalledTimes(direction === "right" ? 1 : 0);
  expect(onDismiss).toHaveBeenCalledTimes(direction === "left" ? 1 : 0);
  await act(async () => tree.unmount());
});

it("blocks duplicate approvals while saving, shows Retry on failure, and calls onApprovedExit after success", async () => {
  let rejectFirst!: (reason?: unknown) => void;
  const onApprove = jest
    .fn<(id: string, categoryId?: string | null) => Promise<void>>()
    .mockImplementationOnce(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectFirst = reject;
        })
    )
    .mockResolvedValueOnce(undefined);
  const onApprovedExit = jest.fn<(id: string) => void>();
  const onDismiss = jest.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined);

  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      <PendingTransactionCard
        transaction={pendingTx}
        onApprove={onApprove}
        onApprovedExit={onApprovedExit}
        onDismiss={onDismiss}
        onPickCategory={jest.fn()}
      />
    );
  });

  const approveBtn = tree.root.findAll(
    (n) => n.props.accessibilityLabel === "Approve Blue Tokai"
  )[0];
  await act(async () => {
    approveBtn.props.onPress();
    approveBtn.props.onPress(); // duplicate tap while saving
  });
  expect(onApprove).toHaveBeenCalledTimes(1);
  expect(onApprovedExit).not.toHaveBeenCalled();

  // Fail first attempt -> Retry appears
  await act(async () => {
    rejectFirst(new Error("Network error"));
  });
  const retryBtn = tree.root.findAll(
    (n) => n.props.accessibilityLabel === "Retry approval"
  )[0];
  expect(retryBtn).toBeDefined();
  expect(onApprovedExit).not.toHaveBeenCalled();

  // Retry succeeds -> onApprovedExit fires
  await act(async () => {
    retryBtn.props.onPress();
  });
  expect(onApprove).toHaveBeenCalledTimes(2);
  expect(onApprovedExit).toHaveBeenCalledWith("pend-1");
  await act(async () => tree.unmount());
});
