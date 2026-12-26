import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const MOBILE_REFRESH_TOKEN_KEY = "tvp_mobile_refresh_token";

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function isAndroidNative(): boolean {
  return Capacitor.getPlatform() === "android";
}

export async function getStoredRefreshToken(): Promise<string | null> {
  if (!isNativeApp()) return null;
  try {
    const { value } = await Preferences.get({ key: MOBILE_REFRESH_TOKEN_KEY });
    return value && value.trim().length > 0 ? value : null;
  } catch {
    return null;
  }
}

export async function setStoredRefreshToken(
  token: string | null | undefined,
): Promise<void> {
  if (!isNativeApp() || !token || token.trim().length === 0) return;
  try {
    await Preferences.set({ key: MOBILE_REFRESH_TOKEN_KEY, value: token });
  } catch {
    // ignore storage errors on native bridge
  }
}

export async function clearStoredRefreshToken(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await Preferences.remove({ key: MOBILE_REFRESH_TOKEN_KEY });
  } catch {
    // ignore storage errors on native bridge
  }
}
