import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { formatDate, formatDateTime } from "./format-date.ts";

describe("formatDate", () => {
  it("formats a valid timestamp as a long date", () => {
    let formatted = formatDate("2026-09-08T12:00:00.000Z");
    assert.ok(formatted.includes("2026"));
    assert.notEqual(formatted, "Unknown");
  });

  it("reads Unknown for unparseable values", () => {
    assert.equal(formatDate(""), "Unknown");
    assert.equal(formatDate("not-a-date"), "Unknown");
  });
});

describe("formatDateTime", () => {
  it("includes the time of day on top of the date", () => {
    let timestamp = "2026-09-08T12:00:00.000Z";
    let formatted = formatDateTime(timestamp);
    assert.ok(formatted.includes("2026"));
    assert.notEqual(formatted, formatDate(timestamp));
  });

  it("reads Unknown for unparseable values", () => {
    assert.equal(formatDateTime(""), "Unknown");
    assert.equal(formatDateTime("not-a-date"), "Unknown");
  });
});
