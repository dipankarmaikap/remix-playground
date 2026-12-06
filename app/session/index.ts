import { createCookie } from "remix/cookie";
import type { Database } from "remix/data-table";
import type { SessionStorage } from "remix/session";

import { appConfig } from "../config.ts";
import { currentRequestMeta } from "./request-meta.ts";
import {
  createHybridSessionStorage,
  DEFAULT_SESSION_TTL_MS,
} from "./storage.ts";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
export const SESSION_TTL_MS = DEFAULT_SESSION_TTL_MS;

const DEMO_SECRET = "development-only-session-secret-change-me";
export const TEST_SECRET = "test-only-session-secret-change-me";
const MIN_SECRET_LENGTH = 32;
const KNOWN_BAD_SECRETS = new Set([DEMO_SECRET, TEST_SECRET]);

/**
 * Resolve the cookie signing secret. Tests may fall back to a fixed local
 * value; every other environment must supply a long, non-published secret and
 * must fail at startup rather than sign cookies with a known value.
 */
export function resolveSessionSecret(
  env: NodeJS.ProcessEnv = process.env,
): string {
  let secret = env.SESSION_SECRET?.trim();

  if (env.NODE_ENV === "test") {
    return secret || TEST_SECRET;
  }

  if (!secret || KNOWN_BAD_SECRETS.has(secret)) {
    throw new Error(
      "SESSION_SECRET must be set to a long random value and must not be a demo or test secret. " +
        "Set SESSION_SECRET before starting the server (required unless NODE_ENV=test).",
    );
  }

  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters long ` +
        "(generate one with `openssl rand -hex 32`).",
    );
  }

  return secret;
}

// Fail fast at import time (before server.listen) so production never signs
// cookies with a demo or empty secret.
let secret = resolveSessionSecret();

// A TLS-terminating proxy can leave the request URL as http://, so derive Secure
// from the configured public origin when one is set. Production always forces
// Secure (and readAppConfig rejects a plain-HTTP PUBLIC_ORIGIN there); otherwise
// let the middleware infer it per request.
let secure =
  process.env.NODE_ENV === "production"
    ? true
    : appConfig.publicOrigin
      ? appConfig.publicOrigin.startsWith("https:")
      : undefined;

export const sessionCookie = createCookie("__session", {
  secrets: [secret],
  httpOnly: true,
  secure,
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
});

/**
 * Anonymous sessions stay in the signed cookie so CSRF-only visits do not touch
 * the database. Authenticated sessions move into the `sessions` table and the
 * cookie carries only `db:<id>`.
 */
export function createAppSessionStorage(database: Database): SessionStorage {
  return createHybridSessionStorage(database, {
    ttlMs: SESSION_TTL_MS,
    requestMeta: currentRequestMeta,
  });
}
