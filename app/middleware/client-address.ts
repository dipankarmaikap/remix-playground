const clientAddresses = new WeakMap<Request, string>();

/** Bind the adapter-supplied connection address to one request. */
export function setClientAddress(request: Request, address: string): void {
  clientAddresses.set(request, address);
}

/**
 * The adapter-supplied connection address, or `undefined` when the request did
 * not come through the Node adapter (for example `router.fetch` in tests).
 * Forwarded headers are never read here; only the adapter's value is trusted.
 */
export function getClientAddress(request: Request): string | undefined {
  return clientAddresses.get(request);
}
