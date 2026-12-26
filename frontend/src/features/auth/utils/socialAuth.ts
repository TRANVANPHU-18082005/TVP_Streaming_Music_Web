import { Browser } from "@capacitor/browser";
import { env } from "@/config/env";
import { isNativeApp } from "@/lib/mobileAuth";

export type SocialAuthProvider = "google" | "facebook";

/**
 * Starts OAuth login/linking for Google or Facebook.
 * - On web: full-page redirect to backend OAuth start endpoint.
 * - On native Capacitor: opens Chrome Custom Tabs / SFSafariViewController
 *   with `?platform=mobile` so the backend redirects back via custom URL scheme
 *   (`site.tvpmusic.app://oauth/...`) into the app.
 */
export async function startSocialAuth(
  provider: SocialAuthProvider,
): Promise<void> {
  const baseUrl = `${env.API_URL}/auth/${provider}`;
  if (!isNativeApp()) {
    window.location.href = baseUrl;
    return;
  }

  await Browser.open({
    url: `${baseUrl}?platform=mobile`,
    presentationStyle: "popover",
  });
}
