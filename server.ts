import { type FetchHandler, serve } from "remix/node-fetch-server";

import { assets } from "./app/assets.ts";
import { appConfig } from "./app/config.ts";
import { db, migrateDatabase } from "./app/db.ts";
import { setClientAddress } from "./app/middleware/rate-limit.ts";
import { router } from "./app/router.ts";

// Apply migrations before accepting traffic. Importing the router already
// validates the session secret (see app/session/index.ts) before listen.
await migrateDatabase(db);

const { port, hmrProxyPort } = appConfig;
const isHmr = process.env.REMIX_NODE_HMR === "1";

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

  await db.close();
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
