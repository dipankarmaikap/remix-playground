import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { resolveSessionSecret } from "./index.ts";

describe("resolveSessionSecret", () => {
  it("throws outside tests when no secret is configured", () => {
    assert.throws(
      () => resolveSessionSecret({ NODE_ENV: "production" }),
      /SESSION_SECRET/,
    );
    assert.throws(
      () => resolveSessionSecret({ NODE_ENV: "development" }),
      /SESSION_SECRET/,
    );
    assert.throws(
      () =>
        resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: "   " }),
      /SESSION_SECRET/,
    );
  });

  it("rejects known demo and test secrets outside tests", () => {
    for (let value of [
      "development-only-session-secret-change-me",
      "test-only-session-secret-change-me",
    ]) {
      assert.throws(
        () =>
          resolveSessionSecret({
            NODE_ENV: "production",
            SESSION_SECRET: value,
          }),
        /SESSION_SECRET/,
      );
      assert.throws(
        () =>
          resolveSessionSecret({
            NODE_ENV: "development",
            SESSION_SECRET: value,
          }),
        /SESSION_SECRET/,
      );
    }
  });

  it("rejects secrets shorter than 32 characters outside tests", () => {
    assert.throws(
      () =>
        resolveSessionSecret({
          NODE_ENV: "production",
          SESSION_SECRET: "short",
        }),
      /at least 32 characters/,
    );
    assert.throws(
      () =>
        resolveSessionSecret({
          NODE_ENV: "development",
          SESSION_SECRET: "short",
        }),
      /at least 32 characters/,
    );
  });

  it("allows a fixed fallback in tests", () => {
    assert.equal(
      resolveSessionSecret({ NODE_ENV: "test" }),
      "test-only-session-secret-change-me",
    );
    assert.equal(
      resolveSessionSecret({ NODE_ENV: "test", SESSION_SECRET: "   " }),
      "test-only-session-secret-change-me",
    );
  });

  it("returns a configured production secret, trimmed", () => {
    let secret = "a-long-random-production-secret-0123456789";
    assert.equal(
      resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: secret }),
      secret,
    );
    assert.equal(
      resolveSessionSecret({
        NODE_ENV: "production",
        SESSION_SECRET: `  ${secret}  `,
      }),
      secret,
    );
  });
});
