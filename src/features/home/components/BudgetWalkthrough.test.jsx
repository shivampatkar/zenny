import React from "react";
import { beforeEach, expect, it, jest } from "@jest/globals";
import { act, create } from "react-test-renderer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BudgetWalkthrough, requestBudgetWalkthroughReplay } from "./BudgetWalkthrough";

let mockReducedMotion = false;
let mockFocused = true;

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("@/theme", () => ({ useTheme: () => ({ colors: {}, fonts: {} }) }));
jest.mock("lucide-react-native", () => ({ ArrowRight: () => null, BookOpen: () => null }));
jest.mock("react-native-reanimated", () => ({
  useReducedMotion: () => mockReducedMotion,
}));
jest.mock("expo-router", () => {
  const ReactActual = require("react");
  return {
    useFocusEffect: (cb) => {
      ReactActual.useEffect(() => {
        if (!mockFocused) return undefined;
        return cb();
      }, [cb]);
    },
  };
});
jest.mock("expo-image", () => {
  const ReactActual = require("react");
  return {
    Image: (props) => ReactActual.createElement("ExpoImage", props),
  };
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockReducedMotion = false;
  mockFocused = true;
});

it("renders opening illustration, plays one-shot coins on Reserve ₹2,000, respects Back replay and reduced motion, and never writes to a real book", async () => {
  let tree;
  async function visit() {
    await act(async () => {
      tree = create(<BudgetWalkthrough />);
    });
  }
  function hasText(label) {
    return tree.root.findAll((node) => node.props.children === label).length > 0;
  }
  function findImages() {
    return tree.root.findAll((node) => node.type === "ExpoImage");
  }
  async function press(label) {
    let button = tree.root.findAll((node) => node.props.children === label)[0];
    while (button && !button.props.onPress) button = button.parent;
    if (!button) throw new Error(`Missing button: ${label}`);
    await act(async () => {
      button.props.onPress();
    });
  }

  await visit();
  expect(hasText("Try a practice budget")).toBe(true);

  await press("Try a practice budget");
  expect(hasText("Start with an account")).toBe(true);
  // Step 0 shows opening illustration
  expect(findImages()).toHaveLength(1);

  await press("Add ₹5,000");
  expect(hasText("₹5,000")).toBe(true);
  expect(findImages()).toHaveLength(0);

  // Reserve ₹2,000 moves to ₹3,000 and plays one-shot coins illustration
  await press("Reserve ₹2,000");
  expect(hasText("₹3,000")).toBe(true);
  const firstPlayImages = findImages();
  expect(firstPlayImages).toHaveLength(1);
  expect(firstPlayImages[0].props.autoplay).toBe(true);

  // Incidental rerender does not increment playback source/restart
  const firstSource = firstPlayImages[0].props.source;
  await act(async () => {
    tree.update(<BudgetWalkthrough />);
  });
  expect(findImages()[0].props.source).toBe(firstSource);

  // Back -> Reserve ₹2,000 replays once
  await press("Back");
  await press("Reserve ₹2,000");
  expect(findImages()).toHaveLength(1);

  // Reduced motion switches to still version with autoplay=false
  mockReducedMotion = true;
  await act(async () => {
    tree.update(<BudgetWalkthrough />);
  });
  expect(findImages()[0].props.autoplay).toBe(false);
  expect(findImages()[0].props.source).not.toBe(firstSource);

  mockReducedMotion = false;
  await press("Spend ₹250");
  expect(hasText("₹2,750")).toBe(true);
  await press("Finish walkthrough");

  expect(hasText("Try a practice budget")).toBe(false);
  // Ensure walkthrough never wrote to any real book key
  const writtenKeys = AsyncStorage.setItem.mock.calls.map(([k]) => k);
  expect(writtenKeys.every((k) => k === "@zenny:budget_walkthrough_v1")).toBe(true);
  await act(async () => tree.unmount());

  // Returning visit hides Home invitation; replay opens step 0
  await visit();
  expect(hasText("Try a practice budget")).toBe(false);
  await act(async () => {
    requestBudgetWalkthroughReplay();
  });
  expect(hasText("Start with an account")).toBe(true);
  await press("Skip");
  expect(hasText("Start with an account")).toBe(false);
  await act(async () => tree.unmount());
});
