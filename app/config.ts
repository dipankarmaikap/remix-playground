/**
 * Deployment configuration, read once at startup. Keep environment parsing out
 * of request handlers so a running server never observes a changed setting.
 */
export interface AppConfig {
  /**
   * Trust `Forwarded` / `X-Forwarded-*` headers. Only enable this when the app
   * is reachable exclusively through a proxy that overwrites those headers,
   * otherwise clients can spoof the public origin and client address.
   */
  trustProxy: boolean;
  /** Client-facing origin for CSRF checks when it differs from the request URL. */
  publicOrigin?: string;
  /** HTTP port for the app (or the HMR proxy when running `npm run hmr`). */
  port: number;
  /** Port the app prints when an HMR proxy forwards to it. */
  hmrProxyPort: number | null;
  /** Port used by the HMR event channel. */
  hmrPort: number;
  /** Port used by the app process behind the HMR proxy. */
  appPort: number;
}

function enabled(value: string | undefined): boolean {
  let normalized = value?.trim().toLowerCase();
  return normalized === "1" || normalized === "true";
}

function readPort(
  value: string | undefined,
  name: string,
  fallback: number,
): number {
  if (!value?.trim()) return fallback;
  let port = Number(value.trim());
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be an integer port between 1 and 65535`);
  }
  return port;
}

function nextPort(port: number, name: string): number {
  if (port >= 65535)
    throw new Error(`${name} must be an integer port between 1 and 65535`);
  return port + 1;
}

export function readAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  let configuredOrigin = env.PUBLIC_ORIGIN?.trim();
  let publicOrigin: string | undefined;

  if (configuredOrigin) {
    let parsed: URL;
    try {
      parsed = new URL(configuredOrigin);
    } catch {
      throw new Error(
        "PUBLIC_ORIGIN must be an absolute URL such as https://example.com",
      );
    }
    if (
      parsed.pathname !== "/" ||
      parsed.search ||
      parsed.hash ||
      parsed.username ||
      parsed.password
    ) {
      throw new Error(
        "PUBLIC_ORIGIN must be an origin only, for example https://example.com",
      );
    }
    publicOrigin = parsed.origin;
    if (env.NODE_ENV === "production" && parsed.protocol !== "https:") {
      throw new Error(
        "PUBLIC_ORIGIN must use https in production so the Secure session cookie is sent",
      );
    }
  }

  let port = readPort(env.PORT, "PORT", 44100);
  let hmrPort = readPort(env.HMR_PORT, "HMR_PORT", nextPort(port, "HMR_PORT"));
  let appPort = readPort(
    env.APP_PORT,
    "APP_PORT",
    nextPort(hmrPort, "APP_PORT"),
  );

  return {
    trustProxy: enabled(env.TRUST_PROXY),
    ...(publicOrigin ? { publicOrigin } : {}),
    port,
    hmrProxyPort: env.HMR_PROXY_PORT
      ? readPort(env.HMR_PROXY_PORT, "HMR_PROXY_PORT", port)
      : null,
    hmrPort,
    appPort,
  };
}

export const appConfig = readAppConfig();
