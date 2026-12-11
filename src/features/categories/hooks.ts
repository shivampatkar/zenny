import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useLedgerScope } from "@/features/ledgers/store";
import { DEFAULT_CATEGORIES } from "./data";
import { Category } from "./types";

const styles: Record<string, string> = {
  food: "food_dining", travel: "transport", fuel: "transport", shopping: "shopping",
  bills: "bills_utilities", health: "health", education: "education", entertainment: "entertainment",
  salary: "salary", freelance: "freelance", refund: "refunds",
};
export function useCategories(): Category[] {
  const { userId } = useLedgerScope();
  const { data } = useQuery({
    queryKey: ["categories", userId], enabled: Boolean(userId),
    queryFn: async () => {
      const { data: rows } = await supabase.from("categories").select("*")
        .eq("user_id", userId!).eq("is_archived", false).order("sort_order").throwOnError();
      return rows.filter(c => !c.parent_id).map(c => {
        const styleId = styles[c.name.toLowerCase()] ?? styles[c.color_key];
        const style = DEFAULT_CATEGORIES.find(item => item.id === styleId);
        return { id: c.id, name: c.name, type: c.kind, icon: style?.icon ?? "MoreHorizontal",
          color: style?.color ?? "#64748B", is_default: true,
          subcategories: rows.filter(sub => sub.parent_id === c.id).map(sub => sub.name) };
      });
    },
  });
  return userId ? data ?? [] : DEFAULT_CATEGORIES;
}
