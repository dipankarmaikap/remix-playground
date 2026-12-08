import { AsyncLocalStorage } from "node:async_hooks";
import type { Middleware } from "remix/router";

import { getClientAddress } from "../middleware/client-address.ts";

const requestStorage = new AsyncLocalStorage<Request>();

// Header values are client-controlled; keep the stored columns bounded.
const MAX_IP_LENGTH = 64;
const MAX_USER_AGENT_LENGTH = 512;

/**
 * Bind the current request so the session store can record IP and user agent
 * without importing the router's typed request context, which would create a
 * circular type between the router and the session store.
 */
export function sessionRequestMeta(): Middleware {
  return (context, next) => requestStorage.run(context.request, next);
}

export function currentRequestMeta(): {
  ip: string | null;
  userAgent: string | null;
} {
  let request = requestStorage.getStore();
  if (!request) return { ip: null, userAgent: null };

  let ip = getClientAddress(request);
  let userAgent = request.headers.get("user-agent");
  return {
    ip: ip ? ip.slice(0, MAX_IP_LENGTH) : null,
    userAgent: userAgent ? userAgent.slice(0, MAX_USER_AGENT_LENGTH) : null,
  };
}
