import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { StatusBar, Style } from "@capacitor/status-bar";
import { isNativeApp } from "@/lib/mobileAuth";

const NATIVE_OAUTH_PROTOCOL = "site.tvpmusic.app:";
const NATIVE_OAUTH_HOST = "oauth";
const ALLOWED_OAUTH_PATHS = new Set([
  "/auth/google/callback",
  "/auth/facebook/callback",
  "/login",
]);

let initialized = false;

export interface InitCapacitorAppOptions {
  onNavigate?: (to: string) => void;
}

export function parseNativeOAuthDeepLink(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol !== NATIVE_OAUTH_PROTOCOL ||
      parsed.hostname !== NATIVE_OAUTH_HOST
    ) {
      return null;
    }
    if (!ALLOWED_OAUTH_PATHS.has(parsed.pathname)) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return null;
  }
}

export function syncNativeStatusBarTheme(isDark: boolean): void {
  if (!isNativeApp()) return;
  void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(
    () => undefined,
  );
}

export function initCapacitorApp(options?: InitCapacitorAppOptions): void {
  if (initialized || !isNativeApp()) return;
  initialized = true;

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");
  syncNativeStatusBarTheme(isDark);

  void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);

  const handleDeepLink = (rawUrl: string) => {
    const target = parseNativeOAuthDeepLink(rawUrl);
    if (!target) return;

    void Browser.close().catch(() => undefined);
    if (options?.onNavigate) {
      options.onNavigate(target);
    } else {
      window.location.assign(target);
    }
  };

  void App.addListener("appUrlOpen", ({ url }) => {
    handleDeepLink(url);
  }).catch(() => undefined);

  void App.getLaunchUrl()
    .then((launch) => {
      if (launch?.url) {
        handleDeepLink(launch.url);
      }
    })
    .catch(() => undefined);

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
