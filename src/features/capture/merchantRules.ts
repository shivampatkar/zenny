import { currentScope } from "@/features/ledgers/store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { areMerchantKeysCompatible } from "./parsers/kotak";

export interface MerchantRule {
  id: string;
  merchant_key: string;
  category_id: string;
  confirmations: number;
  updated_at: string;
}

const storageKey = () => "@zenny:merchant_rules" + (currentScope().userId ? ":" + currentScope().userId : "");

// Seed known popular merchants for instant out-of-the-box delight
export const INITIAL_MERCHANT_RULES: MerchantRule[] = [
  {
    id: "rule-swiggy",
    merchant_key: "swiggy",
    category_id: "food_dining",
    confirmations: 5,
    updated_at: new Date().toISOString(),
  },
  {
    id: "rule-zomato",
    merchant_key: "zomato",
    category_id: "food_dining",
    confirmations: 5,
    updated_at: new Date().toISOString(),
  },
  {
    id: "rule-blinkit",
    merchant_key: "blinkit",
    category_id: "groceries",
    confirmations: 4,
    updated_at: new Date().toISOString(),
  },
  {
    id: "rule-zepto",
    merchant_key: "zepto",
    category_id: "groceries",
    confirmations: 4,
    updated_at: new Date().toISOString(),
  },
  {
    id: "rule-uber",
    merchant_key: "uber",
    category_id: "transport",
    confirmations: 4,
    updated_at: new Date().toISOString(),
  },
  {
    id: "rule-ola",
    merchant_key: "ola",
    category_id: "transport",
    confirmations: 3,
    updated_at: new Date().toISOString(),
  },
  {
    id: "rule-shell",
    merchant_key: "shell fuel station",
    category_id: "transport",
    confirmations: 3,
    updated_at: new Date().toISOString(),
  },
];

export async function getLocalMerchantRules(): Promise<MerchantRule[]> {
  try {
    const raw = await AsyncStorage.getItem(storageKey());
    if (!raw && currentScope().userId) return [];
    if (!raw) {
      await AsyncStorage.setItem(storageKey(), JSON.stringify(INITIAL_MERCHANT_RULES));
      return INITIAL_MERCHANT_RULES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_MERCHANT_RULES;
  }
}

export async function saveLocalMerchantRules(rules: MerchantRule[]): Promise<void> {
  await AsyncStorage.setItem(storageKey(), JSON.stringify(rules));
}

/**
 * Finds category recommendation based on merchant key and prefix matching.
 */
export async function getSuggestedCategory(
  merchantKey: string
): Promise<{ categoryId: string; confidence: "high" | "low"; confirmations: number } | null> {
  if (!merchantKey) return null;
  const rules = await getLocalMerchantRules();

  // 1. Exact match
  const exact = rules.find((r) => r.merchant_key === merchantKey);
  if (exact) {
    return {
      categoryId: exact.category_id,
      confidence: exact.confirmations >= 2 ? "high" : "low",
      confirmations: exact.confirmations,
    };
  }

  // 2. Prefix compatibility match
  for (const rule of rules) {
    if (areMerchantKeysCompatible(merchantKey, rule.merchant_key)) {
      return {
        categoryId: rule.category_id,
        confidence: rule.confirmations >= 2 ? "high" : "low",
        confirmations: rule.confirmations,
      };
    }
  }

  return null;
}

/**
 * Teaches the engine when the user approves a transaction with a given category.
 * If category matches existing, increments confirmation count.
 * If changed, updates category and resets confirmations.
 */
export async function learnMerchantRule(merchantKey: string, categoryId: string): Promise<MerchantRule> {
  const rules = await getLocalMerchantRules();
  const index = rules.findIndex((r) => r.merchant_key === merchantKey);

  const now = new Date().toISOString();
  if (index >= 0) {
    const existing = rules[index];
    const isSameCategory = existing.category_id === categoryId;
    const updated: MerchantRule = {
      ...existing,
      category_id: categoryId,
      confirmations: isSameCategory ? existing.confirmations + 1 : 1,
      updated_at: now,
    };
    rules[index] = updated;
    await saveLocalMerchantRules(rules);
    return updated;
  }

  const newRule: MerchantRule = {
    id: `rule-${Date.now()}`,
    merchant_key: merchantKey,
    category_id: categoryId,
    confirmations: 1,
    updated_at: now,
  };
  rules.push(newRule);
  await saveLocalMerchantRules(rules);
  return newRule;
}
