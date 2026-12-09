import { css } from "remix/component";

import { theme } from "./theme.ts";

// Shared table pattern for every data table in the app (members, clients,
// and later tables): a keyboard-scrollable wrapper region around a semantic
// table with hairline rows, sticky headers, and a stacked card layout when
// the table's own inline size gets narrow.
//
// Server-rendered pages normally use the <Table> component in ../table.tsx,
// which composes these mixins and wires the wrapper/caption accessibility
// linkage; compose the mixins directly in client entries or custom layouts.
//
// The mixins are deliberately structural and presentation-only. What stays
// page-local, composed alongside them in the same `mix` array:
// - Column widths and alignment, e.g. a local css() with
//   "& th:first-child": { inlineSize: "62%" }. A page that sets column
//   widths must reset them to "auto" inside its own stacked-layout
//   container query, because the generic stacked rules below cannot
//   outrank a page's :first-child/:nth-child width rules.
// - Stacked cell labels: put data-label="Role" on each <td> and the
//   stacked layout prefixes it ("Role: …") with no per-table CSS.
// - Row cell content (avatar/name/badge/action recipes) — see the members
//   page for an example.
//
// Sticky surfaces paint the page ground (gray-100, the shell background):
// a sticky header or row header must cover whatever scrolls beneath it,
// and gray-100 is what the table sits on. A table later placed on a white
// surface should override those backgrounds locally.

export const tableWrapperStyle = css({
  overflow: "auto",
  maxInlineSize: "100%",
  maxBlockSize: "min(32rem, 70vh)",
  containerType: "inline-size",
});

export const tableStyle = css({
  inlineSize: "100%",
  // Separate borders let sticky headers paint their own surface while the
  // row hairlines stay crisp during scroll.
  borderCollapse: "separate",
  borderSpacing: 0,
  "& th, & td": {
    // Inline padding is 1rem (16px), which the spacing scale has no named
    // step for.
    paddingBlock: theme.spacing["3"],
    paddingInline: "1rem",
    textAlign: "start",
    verticalAlign: "middle",
    borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  },
  "& caption": {
    position: "absolute",
    inlineSize: "1px",
    blockSize: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    border: 0,
  },
  "& thead": {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 1,
    background: theme.color["gray-100"],
    color: theme.color["gray-600"],
    fontSize: theme.font.size.xs,
    fontWeight: theme.font.weight.semibold,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
  "& thead th": {
    paddingBlockStart: 0,
  },
  "& tbody th": {
    position: "sticky",
    insetInlineStart: 0,
    zIndex: 1,
    background: theme.color["gray-100"],
  },
  "& tbody tr:hover th, & tbody tr:hover td": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 3%, ${theme.color["gray-100"]})`,
  },
  "& tbody tr:last-child th, & tbody tr:last-child td": {
    borderBlockEnd: 0,
  },
  "@container (width < 600px)": {
    "&, & thead, & tbody, & tr, & th, & td": { display: "block" },
    // The stacked layout replaces column headers with per-cell labels, so
    // the header row leaves both the layout and the accessibility tree.
    "& thead": { display: "none" },
    "& tr": {
      marginBlockEnd: theme.spacing["3"],
      borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
    },
    "& tbody th": {
      position: "sticky",
      insetBlockStart: 0,
      zIndex: 2,
      background: theme.color["gray-100"],
    },
    "& td[data-label]::before": { content: 'attr(data-label) ": "' },
    "& th, & td": { whiteSpace: "normal" },
  },
});
