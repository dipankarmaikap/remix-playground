import { type FetchHandler, serve } from "remix/node-fetch-server";

import { assets } from "./app/assets.ts";
import { appConfig } from "./app/config.ts";
import { db, migrateDatabase } from "./app/db.ts";
import { setClientAddress } from "./app/middleware/client-address.ts";
import { router } from "./app/router.ts";

// Apply migrations before accepting traffic. Importing the router already
// validates the session secret (see app/session/index.ts) before listen.
await migrateDatabase(db);

const { port, hmrProxyPort } = appConfig;
const isHmr = process.env.REMIX_NODE_HMR === "1";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function onError(error: unknown): Response {
  console.error("Unhandled request error:", error);
  let detail =
    process.env.NODE_ENV === "production"
      ? "Please try again later."
      : error instanceof Error
        ? error.message
        : String(error);

  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Error</title></head><body style="font-family:Inter,system-ui,sans-serif;padding:2rem;line-height:1.5;color:#111827;background:#f9fafb"><main><h1 style="margin:0 0 0.5rem;font-size:1.5rem">Something went wrong</h1><p style="margin:0 0 1rem;color:#4b5563">${escapeHtml(detail)}</p><a href="/" style="color:#1d4ed8">Go home</a></main></body></html>`,
    {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/html; charset=UTF-8",
      },
    },
  );
}

// With TRUST_PROXY enabled the adapter rewrites the request URL from trusted
// forwarded headers, so CSRF's same-origin check sees the client-facing HTTPS
// origin. The adapter-supplied client address is bound to the request below and
// is the only value the rate limiter trusts; forwarded headers sent by clients
// are never read there.
const handle: FetchHandler = (request, client) => {
  setClientAddress(request, client.address);
  return router.fetch(request);
};

// serve() handles the socket lifecycle: on shutdown it stops accepting new
// connections, closes idle and speculative ones immediately, and drains
// in-flight requests before resolving.
const server = await serve({
  port,
  trustProxy: appConfig.trustProxy || isHmr,
  fetch: handle,
  onError,
});

if (isHmr) {
  let nodeHmr = await import("remix/node-hmr/runtime");
  nodeHmr.emitServerReady();
}

console.log(
  `Server listening on http://localhost:${hmrProxyPort ?? server.port}`,
);

let shuttingDown = false;

const configuredGrace = Number.parseInt(
  process.env.SHUTDOWN_GRACE_MS ?? "",
  10,
);
const shutdownGraceMs =
  Number.isFinite(configuredGrace) && configuredGrace >= 0
    ? configuredGrace
    : 30_000;

async function shutdown() {
  if (shuttingDown) {
    // A second signal escalates an in-progress graceful shutdown.
    await server.stop(true);
    return;
  }

  shuttingDown = true;

  if (process.env.NODE_ENV === "development") {
    await server.stop(true);
  } else {
    // Let in-flight requests finish, but force them closed if they outlive the
    // deployment's grace period.
    let forceClose = setTimeout(() => {
      console.warn(
        `Closing remaining server connections after ${shutdownGraceMs}ms`,
      );
      void server.stop(true);
    }, shutdownGraceMs);
    forceClose.unref();

    await server.stop();
    clearTimeout(forceClose);
  }

  try {
    await assets.close();
  } catch (error) {
    console.error("Failed to close asset server:", error);
    process.exitCode = 1;
  }

  try {
    await db.close();
  } catch (error) {
    // Ignore double-close during shutdown; node:sqlite reports this as
    // ERR_INVALID_STATE with "database is not open".
    let code =
      error && typeof error === "object"
        ? (error as { code?: unknown }).code
        : undefined;
    let message = error instanceof Error ? error.message : "";
    if (code !== "ERR_INVALID_STATE" && !/closed|not open/i.test(message)) {
      console.error("Failed to close database:", error);
      process.exitCode = 1;
    }
  }
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
