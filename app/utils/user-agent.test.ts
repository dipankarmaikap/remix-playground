import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { summarizeUserAgent } from "./user-agent.ts";

describe("summarizeUserAgent", () => {
  it("labels common desktop and mobile browsers", () => {
    assert.equal(
      summarizeUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
      ),
      "Chrome on Windows",
    );
    assert.equal(
      summarizeUserAgent(
        "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0",
      ),
      "Edge on Windows",
    );
    assert.equal(
      summarizeUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:120.0) Gecko/20100101 Firefox/120.0",
      ),
      "Firefox on macOS",
    );
    assert.equal(
      summarizeUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
      ),
      "Safari on iOS",
    );
    assert.equal(
      summarizeUserAgent(
        "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36",
      ),
      "Chrome on Android",
    );
  });

  it("falls back for a missing or unrecognized value", () => {
    assert.equal(summarizeUserAgent(null), "Unknown device");
    assert.equal(summarizeUserAgent("curl/8.4.0"), "Unknown device");
  });
});
