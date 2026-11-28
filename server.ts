import * as http from "node:http";
import {
  createRequestListener,
  type FetchHandler,
} from "remix/node-fetch-server";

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

const server = http.createServer(
  createRequestListener(handle, { trustProxy: appConfig.trustProxy || isHmr }),
);

server.listen(port, () => {
  if (isHmr) {
    import("remix/node-hmr/runtime").then((nodeHmr) =>
      nodeHmr.emitServerReady(),
    );
  }

  console.log(`Server listening on http://localhost:${hmrProxyPort ?? port}`);
});

let shuttingDown = false;

const configuredGrace = Number.parseInt(
  process.env.SHUTDOWN_GRACE_MS ?? "",
  10,
);
const shutdownGraceMs =
  Number.isFinite(configuredGrace) && configuredGrace >= 0
    ? configuredGrace
    : 10_000;

function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  // Stop accepting new work and let in-flight requests drain. Only force them
  // closed if they outlive the deployment's grace period.
  let forceClose = setTimeout(
    () => server.closeAllConnections(),
    shutdownGraceMs,
  );
  forceClose.unref();

  server.close(async () => {
    clearTimeout(forceClose);
    await assets.close();
    await db.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
