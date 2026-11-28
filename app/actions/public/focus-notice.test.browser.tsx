import * as assert from "remix/assert";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { FocusNotice } from "./focus-notice.tsx";

describe("FocusNotice", () => {
  it("focuses the flash notice on the initial page load", async (t) => {
    let { $, cleanup } = render(
      <div>
        <p role="status" data-flash-notice tabIndex={-1}>
          Sign in to view your dashboard.
        </p>
        <FocusNotice />
      </div>,
    );
    t.after(cleanup);

    assert.equal(document.activeElement, $("[data-flash-notice]"));
  });
});
