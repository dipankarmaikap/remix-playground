import * as assert from "remix/assert";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { PageHeader } from "../page-header.tsx";

describe("PageHeader", () => {
  it("renders the heading as the skip-link target, with intro", (t) => {
    let { $, cleanup } = render(
      <PageHeader heading="Clients" intro="Clients in Acme." />,
    );
    t.after(cleanup);

    let heading = $("h1")!;
    assert.equal(heading.textContent, "Clients");
    assert.equal(heading.id, "main-content");
    assert.equal(heading.getAttribute("tabindex"), "-1");
    assert.equal($("p")!.textContent, "Clients in Acme.");
  });

  it("renders children as actions beside the heading", (t) => {
    let { $, cleanup } = render(
      <PageHeader heading="Clients">
        <a href="#new">New client</a>
      </PageHeader>,
    );
    t.after(cleanup);

    let action = $("a")!;
    assert.equal(action.textContent, "New client");
    assert.equal(action.getAttribute("href"), "#new");
    // No intro paragraph when intro is omitted.
    assert.equal($("p"), null);
  });
});
