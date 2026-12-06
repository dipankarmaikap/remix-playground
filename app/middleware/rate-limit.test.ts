import * as assert from "remix/assert";
import { RequestContext, type NextFunction } from "remix/router";
import { describe, it } from "remix/test";

import { createTestRouter } from "../../test/router.ts";
import { post } from "../../test/utils.ts";
import { setClientAddress } from "./client-address.ts";
import { createRateLimiter } from "./rate-limit.ts";

const next: NextFunction = async () => new Response("ok");

function context(
  address?: string,
  method = "POST",
  headers: Record<string, string> = {},
) {
  let request = new Request("http://localhost/login", { method, headers });
  if (address) setClientAddress(request, address);
  return new RequestContext(request);
}

describe("createRateLimiter", () => {
  it("allows two requests, blocks the third with Retry-After and no-store, then clears on reset", async () => {
    let limiter = createRateLimiter({ max: 2, windowMs: 60_000 });
    let request = () => context("203.0.113.10");

    assert.equal((await limiter(request(), next)).status, 200);
    assert.equal(limiter.size, 1);
    assert.equal((await limiter(request(), next)).status, 200);
    assert.equal(limiter.size, 1);

    let blocked = await limiter(request(), next);
    assert.equal(blocked.status, 429);
    assert.match(blocked.headers.get("Retry-After") ?? "", /^\d+$/);
    assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
    assert.match(blocked.headers.get("Cache-Control") ?? "", /no-store/);

    limiter.reset();
    assert.equal(limiter.size, 0);
    assert.equal((await limiter(request(), next)).status, 200);
  });

  it("ignores client-supplied forwarded headers when resolving the client address", async () => {
    let limiter = createRateLimiter({ max: 1, windowMs: 60_000 });

    // Without an adapter-bound address, both requests share the same bucket.
    let first = await limiter(
      context(undefined, "POST", {
        "x-forwarded-for": "198.51.100.1",
        "x-real-ip": "198.51.100.1",
      }),
      next,
    );
    assert.equal(first.status, 200);

    let second = await limiter(
      context(undefined, "POST", {
        "x-forwarded-for": "198.51.100.2",
        "x-real-ip": "198.51.100.2",
      }),
      next,
    );
    assert.equal(second.status, 429);
    assert.equal(limiter.size, 1);
  });

  it("separates clients only when the address comes from the adapter", async () => {
    let limiter = createRateLimiter({ max: 1, windowMs: 60_000 });

    assert.equal((await limiter(context("203.0.113.1"), next)).status, 200);
    assert.equal((await limiter(context("203.0.113.2"), next)).status, 200);
    assert.equal(limiter.size, 2);
  });

  it("does not throttle safe methods", async () => {
    let limiter = createRateLimiter({ max: 1, windowMs: 60_000 });
    let get = () => context("203.0.113.10", "GET");

    assert.equal((await limiter(get(), next)).status, 200);
    assert.equal((await limiter(get(), next)).status, 200);
    assert.equal(limiter.size, 0);
  });

  it("sweeps expired buckets on the next request", async (t) => {
    let now = 1_000;
    t.mock.method(Date, "now", () => now);
    let limiter = createRateLimiter({ max: 1, windowMs: 100 });
    let request = () => context("203.0.113.10");

    assert.equal((await limiter(request(), next)).status, 200);
    assert.equal(limiter.size, 1);

    now += 101;
    assert.equal((await limiter(request(), next)).status, 200);
    assert.equal(limiter.size, 1);
  });

  it("caps bucket growth and counts evictions", async () => {
    let limiter = createRateLimiter({
      max: 1,
      windowMs: 60_000,
      maxBuckets: 2,
    });

    for (let address of ["203.0.113.1", "203.0.113.2", "203.0.113.3"]) {
      assert.equal((await limiter(context(address), next)).status, 200);
    }

    assert.equal(limiter.size, 2);
    assert.equal(limiter.evictions, 1);
  });

  it("throttles auth POSTs in the real router stack and can be reset", async (t) => {
    let router = await createTestRouter(t, {
      rateLimit: { max: 1, windowMs: 60_000 },
    });
    t.after(() => router.rateLimiter.reset());

    let first = await post(router, "/login", {
      email: "nobody@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.notEqual(first.status, 429);

    let blocked = await post(router, "/login", {
      email: "nobody@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
    assert.match(blocked.headers.get("Cache-Control") ?? "", /no-store/);

    router.rateLimiter.reset();
    let afterReset = await post(router, "/login", {
      email: "nobody@example.com",
      password: "correct-horse-battery-staple",
    });
    assert.notEqual(afterReset.status, 429);
  });
});
