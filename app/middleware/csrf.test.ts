import * as assert from "remix/assert";
import { RequestContext, type NextFunction } from "remix/router";
import { Session } from "remix/session";
import { describe, it } from "remix/test";

import { csrfForUnsafeRequests } from "./csrf.ts";

const next: NextFunction = async () => new Response("ok");

function context(
  method: string,
  headers: Record<string, string> = {},
  withSession = true,
) {
  let ctx = new RequestContext(
    new Request("http://localhost/login", { method, headers }),
  );
  if (withSession) {
    let session = new Session();
    session.set("_csrf", "expected-token");
    ctx.set(Session, session);
  }
  return ctx;
}

describe("csrfForUnsafeRequests", () => {
  it("passes safe methods through without a session or provenance headers", async () => {
    let middleware = csrfForUnsafeRequests();

    for (let method of ["GET", "HEAD", "OPTIONS"]) {
      assert.equal(
        (await middleware(context(method, {}, false), next)).status,
        200,
      );
    }
  });

  it("requires provenance headers on unsafe requests", async () => {
    let response = await csrfForUnsafeRequests()(context("POST"), next);

    assert.equal(response.status, 403);
    assert.match(await response.text(), /invalid CSRF origin/);
  });

  it("validates the token against the configured origin on unsafe requests", async () => {
    let middleware = csrfForUnsafeRequests({ origin: "https://example.com" });
    let accepted = context("POST", {
      Origin: "https://example.com",
      "X-Csrf-Token": "expected-token",
    });

    assert.equal((await middleware(accepted, next)).status, 200);

    let wrongOrigin = context("POST", {
      Origin: "https://evil.example",
      "X-Csrf-Token": "expected-token",
    });
    assert.equal((await middleware(wrongOrigin, next)).status, 403);
  });
});
