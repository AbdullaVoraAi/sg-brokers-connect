export const WEB_APP_URL =
  process.env.EXPO_PUBLIC_WEB_APP_URL?.trim().replace(/\/+$/, "") ||
  "http://localhost:3000";

export const WEB_APP_HOST = (() => {
  try {
    return new URL(WEB_APP_URL).hostname.toLowerCase();
  } catch {
    return "";
  }
})();

export const THEME = {
  bg: "#020617",
  surface: "#0f172a",
  surfaceElevated: "#1e293b",
  border: "#1e293b",
  text: "#f8fafc",
  muted: "#94a3b8",
  accent: "#10b981",
  accentDark: "#059669",
  danger: "#f43f5e",
} as const;

/**
 * Broker OAuth / login domains that MUST remain inside the WebView
 * so session redirects return cleanly to /api/brokers/<id>/callback.
 *
 * Non-listed external links (e.g. target="_blank" developer portal setup guides)
 * open in the device's system browser via Linking.openURL.
 */
export const IN_APP_OAUTH_HOSTS = [
  "kite.zerodha.com",
  "api.kite.trade",
  "ant.aliceblueonline.com",
  "a3.aliceblueonline.com",
  "api-t1.fyers.in",
  "myapi.fyers.in",
  "myaccount.fyers.in",
  "api.icicidirect.com",
  "secure.icicidirect.com",
  "account.upstox.com",
  "api.upstox.com",
  "auth.dhan.co",
  "developer.hdfcsky.com",
  "login.5paisa.com",
] as const;

export function shouldLoadInWebView(url: string): boolean {
  if (!url) return false;

  if (
    url === "about:blank" ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return true;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const host = parsed.hostname.toLowerCase();
    if (WEB_APP_HOST && host === WEB_APP_HOST) {
      return true;
    }

    // Keep loopback / emulator host inside WebView for local callback testing
    if (host === "localhost" || host === "127.0.0.1" || host === "10.0.2.2") {
      return true;
    }

    return IN_APP_OAUTH_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
}
