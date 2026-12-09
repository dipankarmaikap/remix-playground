import * as assert from "remix/assert";
import { css } from "remix/component";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { Drawer } from "./drawer.tsx";
import { rootStyleValues } from "./theme.ts";

// The theme variables (--control-12, --spacing-*) are declared on <html> by
// Document in real pages; declare them on the test wrapper so computed
// styles resolve the same way.
const rootVarsStyle = css(rootStyleValues);

describe("Drawer close", () => {
  it("text variant is the shared quiet button wired to the dialog", (t) => {
    let { $, cleanup } = render(
      <div mix={rootVarsStyle}>
        <Drawer.Context id="test-drawer">
          <button id="cancel" mix={Drawer.close({ variant: "text" })}>
            Cancel
          </button>
          <button id="close-icon" mix={Drawer.close()}>
            <span aria-hidden="true">×</span>
          </button>
        </Drawer.Context>
      </div>,
    );
    t.after(cleanup);

    let cancel = $("#cancel")!;
    assert.equal(cancel.getAttribute("commandfor"), "test-drawer");
    assert.equal(cancel.getAttribute("command"), "close");
    assert.equal(cancel.getAttribute("type"), "button");
    // Labelled by its contents, unlike the icon-only variant.
    assert.equal(cancel.getAttribute("aria-label"), null);

    let style = getComputedStyle(cancel);
    assert.equal(style.backgroundColor, "rgba(0, 0, 0, 0)");
    assert.equal(style.borderTopWidth, "0px");
    assert.equal(style.textDecorationLine, "none");
    assert.equal(style.minBlockSize, "48px");

    let icon = $("#close-icon")!;
    assert.equal(icon.getAttribute("commandfor"), "test-drawer");
    assert.equal(icon.getAttribute("command"), "close");
    assert.equal(icon.getAttribute("aria-label"), "Close");
  });
});
