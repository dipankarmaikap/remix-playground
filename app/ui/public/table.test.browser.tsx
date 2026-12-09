import * as assert from "remix/assert";
import { css } from "remix/component";
import { render } from "remix/component/test";
import { describe, it } from "remix/test";

import { Table, type TableColumn } from "../table.tsx";

const wrapperGapStyle = css({
  marginBlockStart: "5px",
});

const tableGapStyle = css({
  marginBlockEnd: "7px",
});

interface TestRow {
  name: string;
  role: string;
}

const memberColumns: TableColumn<TestRow>[] = [
  {
    id: "member",
    header: "Member",
    rowHeader: true,
    width: "62%",
    cell: (row) => row.name,
  },
  {
    id: "role",
    header: "Role",
    width: "28%",
    cell: (row) => row.role,
  },
];

let testRows: TestRow[] = [{ name: "Ada Lovelace", role: "Owner" }];

describe("Table component", () => {
  it("renders a labelled scroll region around a captioned table", (t) => {
    let { $, cleanup } = render(
      <Table
        caption="Members and their organization roles"
        columns={memberColumns}
        rows={testRows}
        rowId={(row) => row.name}
      />,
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

    let headers = $$("thead th");
    assert.equal(headers.length, 2);
    assert.equal(headers[0].textContent, "Member");
    assert.equal(headers[0].getAttribute("scope"), "col");
    assert.equal(headers[1].textContent, "Role");
    assert.equal(headers[1].getAttribute("scope"), "col");

    let rowHeader = $("tbody th")!;
    assert.equal(rowHeader.textContent, "Ada Lovelace");
    assert.equal(rowHeader.getAttribute("scope"), "row");
    // Row-header cells are card titles in the stacked layout, not labelled.
    assert.equal(rowHeader.getAttribute("data-label"), null);

    let cell = $("tbody td")!;
    assert.equal(cell.textContent, "Owner");
    // Derived from the string header — no separate data-label to keep in sync.
    assert.equal(cell.getAttribute("data-label"), "Role");

    // Widths ride on <col> so the stacked layout can simply ignore them.
    let cols = $$("colgroup col");
    assert.equal(cols.length, 2);
    assert.match(cols[0].getAttribute("style") ?? "", /62%/);
    assert.match(cols[1].getAttribute("style") ?? "", /28%/);

    // No column declares a footer, so there is no <tfoot>.
    assert.equal($("tfoot"), null);
  });

  it("composes page-local wrapper and table mixes", (t) => {
    let { $, cleanup } = render(
      <Table
        caption="Members"
        columns={memberColumns}
        rows={testRows}
        wrapperMix={wrapperGapStyle}
        tableMix={tableGapStyle}
      />,
    );
    t.after(cleanup);

    assert.equal(getComputedStyle($('[role="region"]')!).marginTop, "5px");
    assert.equal(getComputedStyle($("table")!).marginBottom, "7px");
  });

  it("renders a sticky footer row and aligns columns from their defs", (t) => {
    let columns: TableColumn<TestRow>[] = [
      {
        id: "member",
        header: "Member",
        rowHeader: true,
        cell: (row) => row.name,
        footer: "2 members",
      },
      {
        id: "actions",
        // A node header has no text to derive a stacked label from, so the
        // label is declared explicitly (like the members page's Actions).
        header: <span>Actions</span>,
        label: "Actions",
        align: "end",
        cell: () => "Edit",
      },
    ];
    let { $, cleanup } = render(
      <Table caption="Members" columns={columns} rows={testRows} />,
    );
    t.after(cleanup);

    let footer = $("tfoot")!;
    assert.equal(getComputedStyle(footer).position, "sticky");
    assert.equal($("tfoot td")!.textContent, "2 members");

    let actionHeader = $$("thead th")[1];
    assert.equal(actionHeader.getAttribute("data-align"), "end");
    assert.equal(getComputedStyle(actionHeader).textAlign, "end");

    let actionCell = $$("tbody td")[0];
    assert.equal(actionCell.getAttribute("data-label"), "Actions");
    assert.equal(actionCell.getAttribute("data-align"), "end");
  });

  it("renders the empty state in a spanning cell when there are no rows", (t) => {
    let { $, cleanup } = render(
      <Table
        caption="Members"
        columns={memberColumns}
        rows={[]}
        empty="No members yet"
      />,
    );
    t.after(cleanup);

    assert.equal($("tbody td")!.textContent, "No members yet");
    assert.equal($("tbody td")!.getAttribute("colspan"), "2");
    assert.equal($("tbody th"), null);
  });

  it("shows the caption when showCaption is set and honours maxBlockSize", (t) => {
    let { $, cleanup } = render(
      <Table
        caption="Members"
        columns={memberColumns}
        rows={testRows}
        showCaption
        maxBlockSize="10rem"
      />,
    );
    t.after(cleanup);

    // Not the visually hidden treatment: the caption lays out as a caption.
    assert.notEqual(getComputedStyle($("caption")!).position, "absolute");
    assert.equal(getComputedStyle($('[role="region"]')!).maxBlockSize, "160px");
  });
});

function $$<T extends Element = Element>(selector: string): T[] {
  return Array.from(document.querySelectorAll<T>(selector));
}
