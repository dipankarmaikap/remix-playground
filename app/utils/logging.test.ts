import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { redactInvitationTokens } from "./logging.ts";

describe("redactInvitationTokens", () => {
  it("redacts the token but keeps the invitation route", () => {
    assert.equal(
      redactInvitationTokens(
        "[03/Dec/2026:10:00:00 +0000] GET /invitations/abc123def456 200 900",
      ),
      "[03/Dec/2026:10:00:00 +0000] GET /invitations/[redacted] 200 900",
    );
    assert.equal(
      redactInvitationTokens("POST /invitations/abc123def456/accept 303 -"),
      "POST /invitations/[redacted]/accept 303 -",
    );
  });

  it("redacts absolute URLs and leaves the query string intact", () => {
    assert.equal(
      redactInvitationTokens(
        "https://example.com/invitations/abc123?from=email -",
      ),
      "https://example.com/invitations/[redacted]?from=email -",
    );
  });

  it("leaves unrelated paths alone", () => {
    assert.equal(
      redactInvitationTokens("GET /app/acme/settings/members 200 1200"),
      "GET /app/acme/settings/members 200 1200",
    );
  });
});
