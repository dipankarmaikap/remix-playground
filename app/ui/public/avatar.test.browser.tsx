import * as assert from "remix/assert";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { Avatar } from "../avatar.tsx";
import { avatar, initials } from "./avatar.ts";

describe("initials", () => {
  it("takes up to two uppercase initials from a name", () => {
    assert.equal(initials("Dipankar Maikap"), "DM");
    assert.equal(initials("amelia rivera"), "AR");
    assert.equal(initials("  Tomás   Okafor  "), "TO");
    assert.equal(initials("Priya"), "P");
    assert.equal(initials("Madonna Ciccone Extra"), "MC");
  });

  it("falls back to ? when there is no name", () => {
    assert.equal(initials(""), "?");
    assert.equal(initials("   "), "?");
  });
});

describe("avatar mixin", () => {
  it("defaults to md and maps sizes to distinct classes", (t) => {
    let { $, cleanup } = render(
      <div>
        <span id="default" mix={avatar()}>
          {initials("Dipankar Maikap")}
        </span>
        <span id="medium" mix={avatar({ size: "md" })}>
          {initials("Dipankar Maikap")}
        </span>
        <span id="small" mix={avatar({ size: "sm" })}>
          AR
        </span>
        <span id="large" mix={avatar({ size: "lg" })}>
          DM
        </span>
      </div>,
    );
    t.after(cleanup);

    let medium = $("#medium")!;
    assert.equal($("#default")!.className, medium.className);
    assert.notEqual($("#small")!.className, medium.className);
    assert.notEqual($("#large")!.className, medium.className);
    assert.notEqual($("#small")!.className, $("#large")!.className);
  });

  it("renders the initials centered in a circle", (t) => {
    let { $, cleanup } = render(
      <span id="avatar" mix={avatar()} aria-hidden="true">
        {initials("Amelia Rivera")}
      </span>,
    );
    t.after(cleanup);

    let node = $("#avatar")!;
    assert.equal(node.textContent, "AR");
    assert.equal(getComputedStyle(node).display, "inline-flex");
    assert.equal(getComputedStyle(node).alignItems, "center");
    assert.equal(getComputedStyle(node).justifyContent, "center");
  });
});

describe("Avatar component", () => {
  it("renders initials from the name, decorative by default", (t) => {
    let { $, cleanup } = render(<Avatar name="Dipankar Maikap" />);
    t.after(cleanup);

    let node = $("span")!;
    assert.equal(node.textContent, "DM");
    assert.equal(node.getAttribute("aria-hidden"), "true");
  });

  it("applies the requested size", (t) => {
    let { $, cleanup } = render(
      <div>
        <div id="medium">
          <Avatar name="Amelia Rivera" />
        </div>
        <div id="small">
          <Avatar name="Amelia Rivera" size="sm" />
        </div>
      </div>,
    );
    t.after(cleanup);

    let medium = $("#medium span")!;
    let small = $("#small span")!;
    assert.equal(medium.textContent, "AR");
    assert.equal(small.textContent, "AR");
    assert.notEqual(small.className, medium.className);
  });
});
