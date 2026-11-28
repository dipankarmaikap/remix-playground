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
  trustProxy: boolean
  /** Client-facing origin for CSRF checks when it differs from the request URL. */
  publicOrigin?: string
}

function enabled(value: string | undefined): boolean {
  let normalized = value?.trim().toLowerCase()
  return normalized === '1' || normalized === 'true'
}

export function readAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  let configuredOrigin = env.PUBLIC_ORIGIN?.trim()
  let publicOrigin: string | undefined

  if (configuredOrigin) {
    let parsed: URL
    try {
      parsed = new URL(configuredOrigin)
    } catch {
      throw new Error('PUBLIC_ORIGIN must be an absolute URL such as https://example.com')
    }
    if (parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password) {
      throw new Error('PUBLIC_ORIGIN must be an origin only, for example https://example.com')
    }
    publicOrigin = parsed.origin
  }

  return { trustProxy: enabled(env.TRUST_PROXY), publicOrigin }
}

export const appConfig = readAppConfig()
