import * as assert from "remix/assert";
import { css } from "remix/component";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { Table } from "../table.tsx";

const wrapperGapStyle = css({
  marginBlockStart: "5px",
});

const tableGapStyle = css({
  marginBlockEnd: "7px",
});

describe("Table component", () => {
  it("renders a labelled scroll region around a captioned table", (t) => {
    let { $, cleanup } = render(
      <Table caption="Members and their organization roles">
        <thead>
          <tr>
            <th scope="col">Member</th>
            <th scope="col">Role</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Ada Lovelace</th>
            <td data-label="Role">Owner</td>
          </tr>
        </tbody>
      </Table>,
    );
    t.after(cleanup);

    let region = $('[role="region"]')!;
    assert.equal(region.getAttribute("tabindex"), "0");

    let caption = $("caption")!;
    assert.equal(caption.textContent, "Members and their organization roles");
    assert.equal(region.getAttribute("aria-labelledby"), caption.id);

    // The caption is visually hidden but stays the table's accessible name.
    assert.equal(getComputedStyle(caption).position, "absolute");
    assert.equal(getComputedStyle(caption).inlineSize, "1px");

    assert.equal($("thead th")!.textContent, "Member");
    assert.equal($("thead th")!.getAttribute("scope"), "col");
    assert.equal($("tbody th")!.textContent, "Ada Lovelace");
    assert.equal($("tbody th")!.getAttribute("scope"), "row");
    assert.equal($("tbody td")!.textContent, "Owner");
    // The stacked small-screen layout prefixes this label ("Role: Owner").
    assert.equal($("tbody td")!.getAttribute("data-label"), "Role");
  });

  it("composes page-local wrapper and table mixes", (t) => {
    let { $, cleanup } = render(
      <Table
        caption="Members"
        wrapperMix={wrapperGapStyle}
        tableMix={tableGapStyle}
      >
        <tbody>
          <tr>
            <td>Ada</td>
          </tr>
        </tbody>
      </Table>,
    );
    t.after(cleanup);

    assert.equal(getComputedStyle($('[role="region"]')!).marginTop, "5px");
    assert.equal(getComputedStyle($("table")!).marginBottom, "7px");
  });
});
