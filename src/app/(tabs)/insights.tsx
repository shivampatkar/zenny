import React from "react";
import { TrendingUp } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { EmptyState } from "@/components/EmptyState";

export default function InsightsScreen() {
  return (
    <Screen title="Insights" subtitle="Cash-flow trends and recurring merchants">
      <EmptyState
        Icon={TrendingUp}
        title="Insights are on the way"
        body="Category breakdowns, month-on-month trends and recurring merchant detection will appear here in Phase 4."
      />
    </Screen>
  );
}
