import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { readAppConfig } from "./config.ts";

describe("readAppConfig", () => {
  it("keeps the proxy disabled unless explicitly enabled", () => {
    assert.equal(readAppConfig({}).trustProxy, false);
    assert.equal(readAppConfig({ TRUST_PROXY: "false" }).trustProxy, false);
    assert.equal(readAppConfig({ TRUST_PROXY: "1" }).trustProxy, true);
    assert.equal(readAppConfig({ TRUST_PROXY: "TRUE" }).trustProxy, true);
  });

  it("normalizes PUBLIC_ORIGIN to an origin-only string", () => {
    assert.equal(
      readAppConfig({ PUBLIC_ORIGIN: "https://example.com/" }).publicOrigin,
      "https://example.com",
    );
    assert.equal(readAppConfig({}).publicOrigin, undefined);
  });

  it("rejects a PUBLIC_ORIGIN with a path or an invalid URL", () => {
    assert.throws(
      () => readAppConfig({ PUBLIC_ORIGIN: "https://example.com/app" }),
      /origin only/,
    );
    assert.throws(
      () => readAppConfig({ PUBLIC_ORIGIN: "example.com" }),
      /absolute URL/,
    );
  });

  it("requires HTTPS for PUBLIC_ORIGIN in production", () => {
    assert.throws(
      () =>
        readAppConfig({
          NODE_ENV: "production",
          PUBLIC_ORIGIN: "http://example.com",
        }),
      /https in production/,
    );
    assert.equal(
      readAppConfig({
        NODE_ENV: "production",
        PUBLIC_ORIGIN: "https://example.com",
      }).publicOrigin,
      "https://example.com",
    );
    assert.equal(
      readAppConfig({
        NODE_ENV: "development",
        PUBLIC_ORIGIN: "http://localhost:44100",
      }).publicOrigin,
      "http://localhost:44100",
    );
  });

  it("defaults and derives the app, HMR event, and HMR app ports", () => {
    let config = readAppConfig({});
    assert.equal(config.port, 44100);
    assert.equal(config.hmrPort, 44101);
    assert.equal(config.appPort, 44102);
    assert.equal(config.hmrProxyPort, null);
  });

  it("accepts configured ports and rejects out-of-range values before listen", () => {
    let config = readAppConfig({
      PORT: "5000",
      HMR_PORT: "5100",
      APP_PORT: "5200",
      HMR_PROXY_PORT: "5300",
    });
    assert.equal(config.port, 5000);
    assert.equal(config.hmrPort, 5100);
    assert.equal(config.appPort, 5200);
    assert.equal(config.hmrProxyPort, 5300);

    for (let name of ["PORT", "HMR_PORT", "APP_PORT", "HMR_PROXY_PORT"]) {
      assert.throws(() => readAppConfig({ [name]: "0" }), /integer port/);
      assert.throws(() => readAppConfig({ [name]: "65536" }), /integer port/);
      assert.throws(() => readAppConfig({ [name]: "abc" }), /integer port/);
    }
  });
});
