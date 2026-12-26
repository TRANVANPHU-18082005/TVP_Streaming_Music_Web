import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { isNativeApp } from "@/lib/mobileAuth";

let initialized = false;

export function syncNativeStatusBarTheme(isDark: boolean): void {
  if (!isNativeApp()) return;
  void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(
    () => undefined,
  );
}

export function initCapacitorApp(): void {
  if (initialized || !isNativeApp()) return;
  initialized = true;

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");
  syncNativeStatusBarTheme(isDark);

  void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);

  // Hardware back button: go back in history when possible, otherwise minimize
  // so Android keeps background audio alive instead of killing the WebView/process.
  void App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack && window.history.length > 1) {
      window.history.back();
    } else {
      void App.minimizeApp().catch(() => undefined);
    }
  }).catch(() => undefined);
}
