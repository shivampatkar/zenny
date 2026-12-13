import { useState, useEffect, useCallback, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { create } from "zustand";

const BIOMETRIC_LOCK_STORAGE_KEY = "@zenny:biometric_lock_enabled";

interface AppLockState {
  isLockEnabled: boolean;
  isLocked: boolean;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  unlock: () => void;
  lock: () => void;
  loadSetting: () => Promise<void>;
}

export const useAppLockStore = create<AppLockState>((set, get) => ({
  isLockEnabled: false,
  isLocked: false,
  setLockEnabled: async (enabled: boolean) => {
    await AsyncStorage.setItem(BIOMETRIC_LOCK_STORAGE_KEY, JSON.stringify(enabled));
    set({ isLockEnabled: enabled });
  },
  unlock: () => set({ isLocked: false }),
  lock: () => {
    if (get().isLockEnabled) {
      set({ isLocked: true });
    }
  },
  loadSetting: async () => {
    try {
      const raw = await AsyncStorage.getItem(BIOMETRIC_LOCK_STORAGE_KEY);
      if (raw) {
        const enabled = JSON.parse(raw);
        set({ isLockEnabled: enabled });
      }
    } catch {
      // Default to false
    }
  },
}));

export function useAppLock() {
  const { isLockEnabled, isLocked, setLockEnabled, unlock, lock, loadSetting } =
    useAppLockStore();
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    loadSetting();
    LocalAuthentication.hasHardwareAsync().then((hasHardware) => {
      if (hasHardware) {
        LocalAuthentication.isEnrolledAsync().then((isEnrolled) => {
          setIsBiometricSupported(isEnrolled);
        });
      }
    });
  }, [loadSetting]);

  const authenticate = useCallback(async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock Zenny",
        fallbackLabel: "Use Device PIN",
        cancelLabel: "Cancel",
        disableDeviceFallback: false,
      });

      if (result.success) {
        unlock();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [unlock]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (nextAppState: AppStateStatus) => {
        if (
          (appState.current === "inactive" || appState.current === "background") &&
          nextAppState === "active"
        ) {
          if (isLockEnabled) {
            lock();
            authenticate();
          }
        }
        appState.current = nextAppState;
      }
    );

    return () => {
      subscription.remove();
    };
  }, [isLockEnabled, lock, authenticate]);

  return {
    isLockEnabled,
    isLocked,
    isBiometricSupported,
    setLockEnabled,
    authenticate,
  };
}
