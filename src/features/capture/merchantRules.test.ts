/* eslint-disable @typescript-eslint/no-require-imports */
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getSuggestedCategory,
  learnMerchantRule,
} from "./merchantRules";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

describe("Merchant Rules Auto-Learning Engine", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("suggests category for seeded merchant with high confidence", async () => {
    const suggestion = await getSuggestedCategory("swiggy");
    expect(suggestion).not.toBeNull();
    expect(suggestion?.categoryId).toBe("food_dining");
    expect(suggestion?.confidence).toBe("high");
  });

  it("returns null for unknown merchant", async () => {
    const suggestion = await getSuggestedCategory("unknown local bakery");
    expect(suggestion).toBeNull();
  });

  it("learns new merchant and increments confidence on confirmation", async () => {
    // 1st confirmation
    await learnMerchantRule("chaayos bangalore", "food_dining");
    let suggestion = await getSuggestedCategory("chaayos bangalore");
    expect(suggestion?.categoryId).toBe("food_dining");
    expect(suggestion?.confidence).toBe("low");
    expect(suggestion?.confirmations).toBe(1);

    // 2nd confirmation
    await learnMerchantRule("chaayos bangalore", "food_dining");
    suggestion = await getSuggestedCategory("chaayos bangalore");
    expect(suggestion?.confidence).toBe("high");
    expect(suggestion?.confirmations).toBe(2);
  });

  it("suggests category via prefix matching for truncated key", async () => {
    // seeded "shell fuel station" should match truncated "shell fuel statio"
    const suggestion = await getSuggestedCategory("shell fuel statio");
    expect(suggestion).not.toBeNull();
    expect(suggestion?.categoryId).toBe("transport");
  });
});
