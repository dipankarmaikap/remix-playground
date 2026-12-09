import * as assert from "remix/assert";
import { css } from "remix/component";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { button } from "./button.ts";
import { rootStyleValues } from "./theme.ts";

// The theme variables (--control-12, --spacing-*) are declared on <html> by
// Document in real pages; declare them on the test wrapper so computed
// styles resolve the same way.
const rootVarsStyle = css(rootStyleValues);

describe("button mixin", () => {
  it("defaults a <button> to type=button but keeps an explicit type", (t) => {
    let { $, cleanup } = render(
      <div>
        <button id="default" mix={button()}>
          Default
        </button>
        <button id="submit" type="submit" mix={button()}>
          Submit
        </button>
      </div>,
    );
    t.after(cleanup);

    assert.equal($("#default")?.getAttribute("type"), "button");
    assert.equal($("#submit")?.getAttribute("type"), "submit");
  });

  it("gives an anchor the button look without button attributes", (t) => {
    let { $, cleanup } = render(
      <div>
        <button id="action" mix={button({ variant: "secondary", size: "sm" })}>
          Action
        </button>
        <a
          id="link"
          href="#cancel"
          mix={button({ variant: "secondary", size: "sm" })}
        >
          Cancel
        </a>
      </div>,
    );
    t.after(cleanup);

    let action = $("#action");
    let link = $("#link");
    assert.ok(action instanceof HTMLButtonElement);
    assert.ok(link instanceof HTMLAnchorElement);

    assert.equal(link.hasAttribute("type"), false);
    assert.equal(link.getAttribute("role"), null);
    assert.equal(link.getAttribute("href"), "#cancel");

    // One recipe: the link and button share the exact same generated classes.
    assert.equal(link.className, action.className);
    assert.equal(getComputedStyle(link).textDecorationLine, "none");
    assert.equal(getComputedStyle(link).display, "inline-flex");
  });

  it("maps variants and sizes to distinct classes", (t) => {
    let { $, cleanup } = render(
      <div>
        <button id="primary" mix={button()}>
          Primary
        </button>
        <button id="primary-again" mix={button({ size: "md" })}>
          Primary again
        </button>
        <button id="small" mix={button({ size: "sm" })}>
          Small
        </button>
        <button id="danger" mix={button({ variant: "danger", size: "sm" })}>
          Danger
        </button>
      </div>,
    );
    t.after(cleanup);

    let primary = $("button#primary")!;
    assert.equal(primary.className, $("#primary-again")!.className);
    assert.notEqual(primary.className, $("#small")!.className);
    assert.notEqual($("#small")!.className, $("#danger")!.className);
  });

  it("renders the quiet variant as a borderless text action", (t) => {
    let { $, cleanup } = render(
      <div mix={rootVarsStyle}>
        <button id="quiet" mix={button({ variant: "quiet", size: "sm" })}>
          Cancel
        </button>
        <button
          id="secondary"
          mix={button({ variant: "secondary", size: "sm" })}
        >
          Secondary
        </button>
      </div>,
    );
    t.after(cleanup);

    let quiet = $("#quiet")!;
    assert.notEqual(quiet.className, $("#secondary")!.className);

    let style = getComputedStyle(quiet);
    assert.equal(style.backgroundColor, "rgba(0, 0, 0, 0)");
    assert.equal(style.borderTopWidth, "0px");
    // Never underlined (that would read as a link); the subtle background
    // tint on hover is the affordance instead.
    assert.equal(style.textDecorationLine, "none");
    // size "sm" keeps a comfortable target despite the borderless look.
    assert.equal(style.minBlockSize, "48px");
    assert.equal(style.paddingTop, "8px");
    assert.equal(style.paddingLeft, "12px");
    assert.equal(style.whiteSpace, "nowrap");
  });
});
