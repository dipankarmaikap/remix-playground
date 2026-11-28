import * as assert from "remix/assert";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { PasswordField } from "./password-field.tsx";

const passwordProps = {
  id: "password",
  name: "password",
  label: "Password",
  autocomplete: "current-password",
} as const;

describe("PasswordField", () => {
  it("toggles the input type, aria-pressed, and label on each click", async (t) => {
    let { $, act, cleanup } = render(<PasswordField {...passwordProps} />);
    t.after(cleanup);

    let button = $("button");
    let input = $("input");
    assert.ok(button instanceof HTMLButtonElement);
    assert.ok(input instanceof HTMLInputElement);

    assert.equal(input.type, "password");
    assert.equal(button.getAttribute("aria-pressed"), "false");
    assert.equal(button.textContent?.trim(), "Show password");

    await act(() => button.click());

    assert.equal(input.type, "text");
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.equal(button.textContent?.trim(), "Hide password");

    await act(() => button.click());

    assert.equal(input.type, "password");
    assert.equal(button.getAttribute("aria-pressed"), "false");
    assert.equal(button.textContent?.trim(), "Show password");
  });

  it("derives the hint id from the input id and links both descriptions", async (t) => {
    let { $, cleanup } = render(
      <PasswordField
        {...passwordProps}
        id="new-password"
        hint="At least 8 characters."
        describedBy="new-password-error"
      />,
    );
    t.after(cleanup);

    assert.ok($("#new-password-hint"));
    assert.equal(
      $("input")?.getAttribute("aria-describedby"),
      "new-password-hint new-password-error",
    );
  });

  it("applies the supplied maximum length to the input", async (t) => {
    let { $, cleanup } = render(
      <PasswordField {...passwordProps} maxLength={1024} />,
    );
    t.after(cleanup);

    let input = $("input");
    assert.ok(input instanceof HTMLInputElement);
    assert.equal(input.maxLength, 1024);
  });

  it("shows the required marker only when the field is required", async (t) => {
    let required = render(<PasswordField {...passwordProps} />);
    t.after(required.cleanup);
    assert.ok(required.$("label span"));

    let optional = render(
      <PasswordField {...passwordProps} required={false} />,
    );
    t.after(optional.cleanup);
    assert.equal(optional.$("label span"), null);
    let optionalInput = optional.$("input");
    assert.ok(optionalInput instanceof HTMLInputElement);
    assert.equal(optionalInput.required, false);
  });

  it("gives the toggle a visible pressed style", async (t) => {
    let { $, act, cleanup } = render(<PasswordField {...passwordProps} />);
    t.after(cleanup);

    let button = $("button");
    assert.ok(button instanceof HTMLButtonElement);
    assert.equal(getComputedStyle(button).textDecorationLine, "none");

    await act(() => button.click());

    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.equal(getComputedStyle(button).textDecorationLine, "underline");
  });

  it("retains the typed value and focus across a toggle", async (t) => {
    let { $, act, cleanup } = render(<PasswordField {...passwordProps} />);
    t.after(cleanup);

    let button = $("button");
    let input = $("input");
    assert.ok(button instanceof HTMLButtonElement);
    assert.ok(input instanceof HTMLInputElement);

    let typed = "correct-horse-battery-staple";
    input.value = typed;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
    assert.equal(document.activeElement, input);

    await act(() => button.click());

    assert.equal(input.type, "text");
    assert.equal(input.value, typed);
    assert.equal(document.activeElement, input);

    await act(() => button.click());

    assert.equal(input.type, "password");
    assert.equal(input.value, typed);
    assert.equal(document.activeElement, input);
  });
});
