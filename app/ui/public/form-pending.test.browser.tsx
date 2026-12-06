import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { installFormPending } from "./form-pending.tsx";

describe("FormPending", () => {
  it("marks a submitted form busy and restores it on pageshow", (t) => {
    let controller = new AbortController();
    t.after(() => controller.abort());

    let form = document.createElement("form");
    let submit = document.createElement("button");
    submit.type = "submit";
    submit.textContent = "Save";
    let named = document.createElement("button");
    named.type = "submit";
    named.name = "organizationId";
    named.value = "org-1";
    let locked = document.createElement("button");
    locked.type = "submit";
    locked.textContent = "Unavailable";
    locked.disabled = true;
    form.append(submit, named, locked);
    document.body.append(form);
    t.after(() => form.remove());

    installFormPending(document, controller.signal);

    // A synthetic submit event does not run the form's default navigation
    // action, so this stays in-page.
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );

    assert.equal(form.getAttribute("aria-busy"), "true");
    assert.equal(submit.disabled, true);
    assert.equal(
      named.disabled,
      false,
      "named submit buttons must keep contributing their value",
    );
    assert.equal(locked.disabled, true, "pre-disabled buttons stay disabled");

    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );

    assert.equal(form.hasAttribute("aria-busy"), false);
    assert.equal(submit.disabled, false);
    assert.equal(
      locked.disabled,
      true,
      "reset must not re-enable a server-disabled control",
    );
  });
});
