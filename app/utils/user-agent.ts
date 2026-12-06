/**
 * A deliberately small user-agent summarizer. It is used only to label a
 * session in the account UI; it is not an authentication input and does not need
 * to be exhaustive.
 */
export function summarizeUserAgent(userAgent: string | null): string {
  if (!userAgent) return "Unknown device";

  let browser = "Unknown browser";
  if (/\bEdg[A-Z]?\//.test(userAgent)) browser = "Edge";
  else if (/\bOPR\/|\bOpera\//.test(userAgent)) browser = "Opera";
  else if (/\bFirefox\/|\bFxiOS\//.test(userAgent)) browser = "Firefox";
  else if (/\bChrome\/|\bCriOS\//.test(userAgent)) browser = "Chrome";
  else if (/\bSafari\//.test(userAgent)) browser = "Safari";

  let os = "Unknown OS";
  if (/iPhone|iPad|iPod/.test(userAgent)) os = "iOS";
  else if (/Android/.test(userAgent)) os = "Android";
  else if (/Windows NT/.test(userAgent)) os = "Windows";
  else if (/Mac OS X|Macintosh/.test(userAgent)) os = "macOS";
  else if (/CrOS/.test(userAgent)) os = "ChromeOS";
  else if (/Linux/.test(userAgent)) os = "Linux";

  if (browser === "Unknown browser" && os === "Unknown OS") {
    return "Unknown device";
  }
  if (browser === "Unknown browser") return os;
  if (os === "Unknown OS") return browser;
  return `${browser} on ${os}`;
}
