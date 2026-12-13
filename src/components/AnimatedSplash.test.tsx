import React from "react";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Text } from "react-native";
import { act, create } from "react-test-renderer";
import {
  AnimatedSplash,
  ZENNY_RIBBON_PATHS,
  ZENNY_SPLASH_PALETTES,
} from "./AnimatedSplash";

let mockReducedMotion = false;
const mockWithTimingCalls: { toValue: number; config?: { duration?: number } }[] = [];
const mockCancelAnimation = jest.fn();

jest.mock("expo-image", () => {
  const ReactActual = jest.requireActual<typeof import("react")>("react");
  return {
    Image: (props: Record<string, unknown>) => ReactActual.createElement("ExpoImage", props),
  };
});

jest.mock("react-native-svg", () => {
  const ReactActual = jest.requireActual<typeof import("react")>("react");
  const make = (name: string) => (props: Record<string, unknown>) =>
    ReactActual.createElement(name, props, props.children as React.ReactNode);
  return {
    __esModule: true,
    default: make("Svg"),
    ClipPath: make("ClipPath"),
    Defs: make("Defs"),
    LinearGradient: make("LinearGradient"),
    Path: make("Path"),
    Rect: make("Rect"),
    Stop: make("Stop"),
  };
});

jest.mock("react-native-reanimated", () => {
  const ReactActual = jest.requireActual<typeof import("react")>("react");
  return {
    __esModule: true,
    default: {
      View: (props: Record<string, unknown>) =>
        ReactActual.createElement("AnimatedView", props, props.children as React.ReactNode),
      createAnimatedComponent: (Comp: React.ComponentType<Record<string, unknown>>) => Comp,
    },
    Easing: {
      cubic: "cubic",
      quad: "quad",
      out: (fn: unknown) => fn,
      inOut: (fn: unknown) => fn,
    },
    useReducedMotion: () => mockReducedMotion,
    useSharedValue: (initial: number) => ({
      value: initial,
      get() {
        return this.value;
      },
      set(next: number) {
        this.value = next;
      },
    }),
    useAnimatedProps: (fn: () => Record<string, unknown>) => fn(),
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    withTiming: (
      toValue: number,
      config?: { duration?: number },
      cb?: (finished: boolean) => void
    ) => {
      mockWithTimingCalls.push({ toValue, config });
      if (cb) cb(true);
      return toValue;
    },
    withDelay: (_delayMs: number, value: number) => value,
    cancelAnimation: (...args: unknown[]) => mockCancelAnimation(...args),
    runOnJS:
      <T extends (...args: never[]) => unknown>(fn: T) =>
      (...args: Parameters<T>) =>
        fn(...args),
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  mockReducedMotion = false;
  mockWithTimingCalls.length = 0;
});

describe("AnimatedSplash", () => {
  it("renders light palette, exact 3 ribbon paths, wordmark, and Money made simple. tagline", async () => {
    const onLayoutReady = jest.fn();
    const onComplete = jest.fn();
    let tree!: ReturnType<typeof create>;

    await act(async () => {
      tree = create(
        <AnimatedSplash
          isDark={false}
          ready={false}
          onLayoutReady={onLayoutReady}
          onComplete={onComplete}
        />
      );
    });

    const overlay = tree.root.findByProps({ testID: "animated-splash" });
    expect(overlay.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: ZENNY_SPLASH_PALETTES.light.background }),
      ])
    );

    expect(tree.root.findByProps({ testID: "ribbon-top" }).props.d).toBe(ZENNY_RIBBON_PATHS.top);
    expect(tree.root.findByProps({ testID: "ribbon-mid" }).props.d).toBe(ZENNY_RIBBON_PATHS.mid);
    expect(tree.root.findByProps({ testID: "ribbon-bottom" }).props.d).toBe(
      ZENNY_RIBBON_PATHS.bottom
    );

    const stops = tree.root.findAll((node) => node.type === ("Stop" as unknown));
    expect(stops.map((s) => s.props.stopColor)).toEqual([
      ...ZENNY_SPLASH_PALETTES.light.topStops,
      ...ZENNY_SPLASH_PALETTES.light.midStops,
      ...ZENNY_SPLASH_PALETTES.light.bottomStops,
    ]);

    const taglineNodes = tree.root
      .findAllByType(Text)
      .filter((n) => n.props.children === "Money made simple.");
    expect(taglineNodes).toHaveLength(1);
    expect(tree.root.findByProps({ testID: "animated-splash-wordmark" })).toBeTruthy();

    await act(async () => {
      overlay.props.onLayout();
      overlay.props.onLayout();
    });
    expect(onLayoutReady).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();

    await act(async () => {
      tree.unmount();
    });
    expect(mockCancelAnimation).toHaveBeenCalled();
  });

  it("uses dark palette and fades out promptly when ready without a fixed wait", async () => {
    const onComplete = jest.fn();
    let tree!: ReturnType<typeof create>;

    await act(async () => {
      tree = create(<AnimatedSplash isDark ready onComplete={onComplete} />);
    });

    const overlay = tree.root.findByProps({ testID: "animated-splash" });
    expect(overlay.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: ZENNY_SPLASH_PALETTES.dark.background }),
      ])
    );
    expect(overlay.props.pointerEvents).toBe("none");

    const zeroCalls = mockWithTimingCalls.filter((call) => call.toValue === 0);
    const fadeOutCall = zeroCalls[zeroCalls.length - 1];
    expect(fadeOutCall?.config?.duration).toBeGreaterThanOrEqual(150);
    expect(fadeOutCall?.config?.duration).toBeLessThanOrEqual(200);
    expect(onComplete).toHaveBeenCalledTimes(1);

    await act(async () => {
      tree.unmount();
    });
  });

  it("respects reduced motion by revealing the completed lockup and completing immediately when ready", async () => {
    mockReducedMotion = true;
    const onComplete = jest.fn();
    let tree!: ReturnType<typeof create>;

    await act(async () => {
      tree = create(<AnimatedSplash isDark={false} ready={false} onComplete={onComplete} />);
    });

    expect(mockWithTimingCalls).toHaveLength(0);
    expect(onComplete).not.toHaveBeenCalled();

    await act(async () => {
      tree.update(<AnimatedSplash isDark={false} ready onComplete={onComplete} />);
    });

    expect(mockWithTimingCalls).toHaveLength(0);
    expect(onComplete).toHaveBeenCalledTimes(1);

    await act(async () => {
      tree.unmount();
    });
  });
});
