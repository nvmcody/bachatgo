import { useEffect } from "react";
import { isNativeAndroid, isSmsAutoSyncEnabled, requestSmsPermission, syncCapturedSmsTransactions } from "../lib/mobileSms";

export function MobileSmsSync() {
  useEffect(() => {
    if (!isNativeAndroid() || !isSmsAutoSyncEnabled() || !localStorage.getItem("token")) {
      return;
    }

    let active = true;

    const runSync = async () => {
      try {
        const permission = await requestSmsPermission();
        if (!permission.granted || !active) {
          return;
        }

        await syncCapturedSmsTransactions();
      } catch (error) {
        console.error("Automatic SMS sync failed", error);
      }
    };

    void runSync();
    const interval = window.setInterval(() => {
      void runSync();
    }, 20000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
