import React from "react";
import { beforeEach, expect, it, jest } from "@jest/globals";
import { act, create } from "react-test-renderer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BudgetWalkthrough, requestBudgetWalkthroughReplay } from "./BudgetWalkthrough";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("@/theme", () => ({ useTheme: () => ({ colors: {}, fonts: {} }) }));
jest.mock("lucide-react-native", () => ({ ArrowRight: () => null, BookOpen: () => null }));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

it("shows compact invitation on first visit, supports steps/back/finish, hides for returning users, and replays on request", async () => {
  let tree;
  async function visit() {
    await act(async () => {
      tree = create(<BudgetWalkthrough />);
    });
  }
  function hasText(label) {
    return tree.root.findAll((node) => node.props.children === label).length > 0;
  }
  async function press(label) {
    let button = tree.root.findAll((node) => node.props.children === label)[0];
    while (button && !button.props.onPress) button = button.parent;
    if (!button) throw new Error(`Missing button: ${label}`);
    await act(async () => {
      button.props.onPress();
    });
  }

  // First visit starts collapsed as a compact invitation below Quick Actions
  await visit();
  expect(hasText("Try a practice budget")).toBe(true);
  expect(hasText("Start with an account")).toBe(false);

  // Open interactive walkthrough
  await press("Try a practice budget");
  expect(hasText("Start with an account")).toBe(true);
  await press("Add ₹5,000");
  expect(hasText("₹5,000")).toBe(true);
  await press("Reserve ₹2,000");
  expect(hasText("₹3,000")).toBe(true);
  await press("Back");
  await press("Reserve ₹2,000");
  await press("Spend ₹250");
  expect(hasText("₹2,750")).toBe(true);
  await press("Finish walkthrough");

  // Dismissed from Home once finished
  expect(hasText("Try a practice budget")).toBe(false);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());

  // Returning visit shows no permanent walkthrough card on Home
  await visit();
  expect(hasText("Try a practice budget")).toBe(false);
  expect(hasText("Start with an account")).toBe(false);

  // Replay requested from Settings re-opens step 0
  await act(async () => {
    requestBudgetWalkthroughReplay();
  });
  expect(hasText("Start with an account")).toBe(true);
  await press("Skip");
  expect(hasText("Start with an account")).toBe(false);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
  await act(async () => tree.unmount());
});
