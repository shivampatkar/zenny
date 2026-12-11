import React from "react";
import { expect, it, jest } from "@jest/globals";
import { act, create } from "react-test-renderer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BudgetWalkthrough } from "./BudgetWalkthrough";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("@/theme", () => ({ useTheme: () => ({ colors: {}, fonts: {} }) }));
jest.mock("lucide-react-native", () => ({ ArrowRight: () => null, BookOpen: () => null }));

it("supports practice actions, back, completion, replay and skipping across visits", async () => {
  let tree;
  async function visit() {
    await act(async () => { tree = create(<BudgetWalkthrough />); });
  }
  function hasText(label) {
    return tree.root.findAll(node => node.props.children === label).length > 0;
  }
  async function press(label) {
    let button = tree.root.findAll(node => node.props.children === label)[0];
    while (button && !button.props.onPress) button = button.parent;
    if (!button) throw new Error(`Missing button: ${label}. Screen: ${JSON.stringify(tree.toJSON())}`);
    await act(async () => { button.props.onPress(); });
  }
  await visit();
  await press("Add ₹5,000");
  expect(hasText("₹5,000")).toBe(true);
  await press("Reserve ₹2,000");
  expect(hasText("₹3,000")).toBe(true);
  await press("Back");
  await press("Reserve ₹2,000");
  await press("Spend ₹250");
  expect(hasText("₹2,750")).toBe(true);
  await press("Finish walkthrough");
  await act(async () => tree.unmount());
  await visit();
  await press("Budget walkthrough");
  expect(hasText("Start with an account")).toBe(true);
  await press("Skip");
  expect(hasText("Budget walkthrough")).toBe(true);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
  await act(async () => tree.unmount());
});
