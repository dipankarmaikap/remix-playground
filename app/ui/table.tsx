import type { Handle, MixInput, RemixNode } from "remix/component";

import { tableStyle, tableWrapperStyle } from "./public/table.ts";
import { focusRingStyle, visuallyHiddenStyle } from "./styles.ts";

export { tableStyle, tableWrapperStyle } from "./public/table.ts";

/**
 * One column of a <Table>: header, stacked-layout label, width, and
 * alignment live together here so a page declares each column once instead
 * of repeating it as a <th>, a data-label on every <td>, and :nth-child
 * width CSS.
 */
export interface TableColumn<Row> {
  /** Stable key for the column within the table. */
  id: string;
  /**
   * Header cell content: a string, or a node for headers that need markup
   * (e.g. a visually hidden "Actions"). String headers double as the
   * stacked-layout label unless `label` overrides them.
   */
  header: RemixNode;
  /**
   * Label prefixed to this column's cells in the stacked layout
   * ("Role: Owner"). Defaults to `header` when it is a string. Omit for
   * row-header columns (their cell is the card title) and for cells whose
   * content needs no label.
   */
  label?: string;
  /** Render body cells as <th scope="row"> instead of <td>. */
  rowHeader?: boolean;
  /**
   * Column width as an inline size (e.g. "62%"), applied via <col> so it
   * only affects the real table layout — the stacked layout ignores it.
   */
  width?: string;
  /** Text alignment of the header, body, and footer cells. */
  align?: "start" | "center" | "end";
  /** Render this column's body cell for a row. */
  cell: (row: Row) => RemixNode;
  /**
   * Footer cell content. When any column declares one, the table renders
   * a sticky <tfoot> row with a cell (possibly empty) per column.
   */
  footer?: RemixNode;
  /** Page-local css() layer composed onto this column's header and cells. */
  mix?: MixInput;
}

export interface TableProps<Row> {
  /** Accessible name for the table, rendered as a <caption> (visually
   * hidden unless `showCaption`) and used to label the scroll wrapper. */
  caption: string;
  /** Render the caption visibly instead of visually hidden. */
  showCaption?: boolean;
  /** Column definitions, in display order. */
  columns: readonly TableColumn<Row>[];
  /** Rows to render, one <tr> per row. */
  rows: readonly Row[];
  /** Stable key per row; falls back to the row index when omitted. */
  rowId?: (row: Row) => string;
  /**
   * Rendered in a single spanning cell when `rows` is empty, instead of
   * body rows. Without it, an empty table shows only its header.
   */
  empty?: RemixNode;
  /** Scroll wrapper max block size, overriding the shared default
   * (min(32rem, 70vh)) — e.g. "none" for a table that grows with the page. */
  maxBlockSize?: string;
  /** Page-local css() layer for the scroll wrapper (e.g. its top margin),
   * composed after the shared wrapper style. */
  wrapperMix?: MixInput;
  /** Page-local css() layer for the <table>, composed after the shared
   * table style. Prefer column width/align/mix over :nth-child rules. */
  tableMix?: MixInput;
}

/**
 * Shared data-table scaffold for server-rendered pages: the
 * keyboard-scrollable region wrapper and semantic table from
 * ./public/table.ts, with the wrapper's aria-labelledby wired to the
 * caption id (the one piece of cross-element coordination a table has,
 * linked via handle.id the way Drawer links its title/description ids).
 *
 * This is a TanStack-lite shape adapted to server rendering: pages pass
 * column definitions plus rows, and the component owns <thead>/<tbody>/
 * <tfoot> emission, scope/data-align/data-label wiring, <col> widths, and
 * the empty state. There is deliberately no Table.Context like
 * Drawer/Menu have: those coordinate open/close/focus state across parts,
 * and a table carries no such state. If sorting or selection ever needs
 * cross-part state, that is the point to add a Context.
 *
 * Column cell renderers are functions, so this component is for
 * server-rendered pages only (function props cannot cross into a client
 * entry). Client entries that need a table can skip this component and
 * compose tableWrapperStyle/tableStyle from ./public/table.ts directly.
 */
export function Table<Row>(handle: Handle<TableProps<Row>>) {
  let captionId = `${handle.id}-caption`;

  return () => {
    let {
      caption,
      columns,
      empty,
      maxBlockSize,
      rowId,
      rows,
      showCaption,
      tableMix,
      wrapperMix,
    } = handle.props;

    let hasFooter = columns.some((column) => column.footer != null);
    let hasWidths = columns.some((column) => column.width != null);

    function stackedLabel(column: TableColumn<Row>): string | undefined {
      if (column.rowHeader) return undefined;
      if (column.label != null) return column.label;
      return typeof column.header === "string" ? column.header : undefined;
    }

    return (
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        mix={[tableWrapperStyle, wrapperMix, focusRingStyle]}
        style={maxBlockSize != null ? { maxBlockSize } : undefined}
      >
        <table mix={[tableStyle, tableMix]}>
          <caption
            id={captionId}
            mix={showCaption ? undefined : visuallyHiddenStyle}
          >
            {caption}
          </caption>
          {hasWidths ? (
            <colgroup>
              {columns.map((column) => (
                <col
                  key={column.id}
                  style={
                    column.width != null
                      ? { inlineSize: column.width }
                      : undefined
                  }
                />
              ))}
            </colgroup>
          ) : null}
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  data-align={column.align ?? undefined}
                  mix={column.mix}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((row, index) => (
                <tr key={rowId ? rowId(row) : index}>
                  {columns.map((column) =>
                    column.rowHeader ? (
                      <th
                        key={column.id}
                        scope="row"
                        data-align={column.align ?? undefined}
                        mix={column.mix}
                      >
                        {column.cell(row)}
                      </th>
                    ) : (
                      <td
                        key={column.id}
                        data-align={column.align ?? undefined}
                        data-label={stackedLabel(column)}
                        mix={column.mix}
                      >
                        {column.cell(row)}
                      </td>
                    ),
                  )}
                </tr>
              ))
            ) : empty != null ? (
              <tr>
                <td colSpan={columns.length}>{empty}</td>
              </tr>
            ) : null}
          </tbody>
          {hasFooter ? (
            <tfoot>
              <tr>
                {columns.map((column) => (
                  <td
                    key={column.id}
                    data-align={column.align ?? undefined}
                    data-label={stackedLabel(column)}
                    mix={column.mix}
                  >
                    {column.footer}
                  </td>
                ))}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    );
  };
}
