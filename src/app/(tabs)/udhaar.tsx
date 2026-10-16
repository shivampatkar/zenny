import React from "react";
import { HandCoins } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { EmptyState } from "@/components/EmptyState";

export default function UdhaarScreen() {
  return (
    <Screen title="Udhaar Ledgers" subtitle="Gave/took amounts per friend, with reminders">
      <EmptyState
        Icon={HandCoins}
        title="No active udhaar"
        body="Split expenses, track friend balances and send friendly WhatsApp reminders in Phase 4."
      />
    </Screen>
  );
}
