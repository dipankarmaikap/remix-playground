import { css } from "remix/component";

import { theme } from "./theme.ts";

// Shared mixins behind every data table (members, clients, …). Server pages
// normally use <Table> (../table.tsx), which composes these and wires the
// caption/accessibility linkage; client entries compose them directly (and
// apply visuallyHiddenStyle to their own <caption>).
//
// Column widths ride on <col> and alignment on data-align, so neither needs
// a stacked-layout reset of its own (the stacked rules below reset
// data-align — descendant rules outrank a single-class mix on the cell).
// Sticky surfaces paint the page ground (gray-100): a table placed on a
// different surface must override those backgrounds locally.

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
  // Column alignment ([data-align], set by <Table> from each column def).
  // The stacked layout resets these to "start" below.
  '& [data-align="center"]': {
    textAlign: "center",
  },
  '& [data-align="end"]': {
    textAlign: "end",
  },
  // Sticky footer mirrors the header surface; its top hairline separates
  // it from the last body row (whose own bottom border is removed).
  "& tfoot": {
    position: "sticky",
    insetBlockEnd: 0,
    zIndex: 1,
    background: theme.color["gray-100"],
    color: theme.color["gray-600"],
    fontSize: theme.font.size.sm,
    fontWeight: theme.font.weight.semibold,
  },
  "& tfoot th, & tfoot td": {
    borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  },
  "& tfoot tr:last-child th, & tfoot tr:last-child td": {
    borderBlockEnd: 0,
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
    "&, & thead, & tbody, & tfoot, & tr, & th, & td": { display: "block" },
    // The stacked layout replaces column headers with per-cell labels, so
    // the header row leaves both the layout and the accessibility tree.
    // Column widths (<col>) likewise only apply to the real table layout.
    "& thead": { display: "none" },
    "& colgroup, & col": { display: "none" },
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
    // Cards read top-to-bottom, so desktop alignment and nowrap (from an
    // actions column, say) both reset here. The data-align selectors
    // match the specificity of the align rules above and come later in
    // this stylesheet, so they win inside the container query.
    "& th, & td": { whiteSpace: "normal" },
    '& [data-align="center"], & [data-align="end"]': {
      textAlign: "start",
    },
  },
});
