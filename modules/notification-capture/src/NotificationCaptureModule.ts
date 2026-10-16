import { Platform } from "react-native";
import { NativeCapturePayload, PermissionStatus } from "@/features/capture/types";

// Simulated queue for web/iOS/simulator/dev testing
const simulatedQueue: NativeCapturePayload[] = [];

let nativeModule: any = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { requireNativeModule } = require("expo-modules-core");
  if (Platform.OS === "android") {
    nativeModule = requireNativeModule("NotificationCapture");
  }
} catch {
  // Native module not linked yet (e.g. before prebuild or in test)
  nativeModule = null;
}

export const NotificationCapture = {
  getPermissionStatus(): PermissionStatus {
    if (nativeModule?.getPermissionStatus) {
      try {
        return nativeModule.getPermissionStatus();
      } catch (err) {
        console.warn("getPermissionStatus error", err);
      }
    }
    return {
      hasSmsPermission: true,
      hasNotificationListenerPermission: true,
      isIgnoringBatteryOptimizations: true,
    };
  },

  openNotificationListenerSettings(): boolean {
    if (nativeModule?.openNotificationListenerSettings) {
      try {
        return nativeModule.openNotificationListenerSettings();
      } catch (err) {
        console.warn("openNotificationListenerSettings error", err);
      }
    }
    return false;
  },

  requestIgnoreBatteryOptimizations(): boolean {
    if (nativeModule?.requestIgnoreBatteryOptimizations) {
      try {
        return nativeModule.requestIgnoreBatteryOptimizations();
      } catch (err) {
        console.warn("requestIgnoreBatteryOptimizations error", err);
      }
    }
    return false;
  },

  drainQueue(): NativeCapturePayload[] {
    if (nativeModule?.drainQueue) {
      try {
        const nativeItems: NativeCapturePayload[] = nativeModule.drainQueue() || [];
        if (nativeItems.length > 0) {
          return nativeItems;
        }
      } catch (err) {
        console.warn("drainQueue error", err);
      }
    }

    // Drain simulated queue (for testing & demo simulator)
    if (simulatedQueue.length > 0) {
      const items = [...simulatedQueue];
      simulatedQueue.length = 0;
      return items;
    }

    return [];
  },

  /**
   * Helper for in-app simulator to inject mock Kotak SMS or App notifications
   */
  injectSimulatedCapture(payload: Omit<NativeCapturePayload, "id" | "receivedAt"> & { receivedAt?: number }): void {
    simulatedQueue.push({
      id: `sim-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      receivedAt: payload.receivedAt || Date.now(),
      ...payload,
    });
  },
};
