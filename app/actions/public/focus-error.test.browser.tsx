import * as assert from "remix/assert";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { FocusError } from "./focus-error.tsx";

describe("FocusError", () => {
  it("focuses the first invalid field after a failed submit", async (t) => {
    let { $, cleanup } = render(
      <div>
        <input id="email" aria-invalid="true" />
        <input id="password" />
        <FocusError />
      </div>,
    );
    t.after(cleanup);

    assert.equal(document.activeElement, $("input#email"));
  });

  it("focuses the form-level error when no field is invalid", async (t) => {
    let { $, cleanup } = render(
      <div>
        <p data-form-error tabIndex={-1}>
          That email and password don't match.
        </p>
        <FocusError />
      </div>,
    );
    t.after(cleanup);

    assert.equal(document.activeElement, $("[data-form-error]"));
  });
});
