import React from "react";
import { Inbox } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { EmptyState } from "@/components/EmptyState";

export default function InboxScreen() {
  return (
    <Screen title="Pending Inbox" subtitle="Review auto-captured bank transactions">
      <EmptyState
        Icon={Inbox}
        title="All caught up"
        body="When bank SMS or app notifications arrive, they will appear here with one-tap swipe approval."
      />
    </Screen>
  );
}
