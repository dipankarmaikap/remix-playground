import { CacheControl } from "remix/headers";

export const NO_STORE = {
  "Cache-Control": new CacheControl({ noStore: true }).toString(),
} as const;
