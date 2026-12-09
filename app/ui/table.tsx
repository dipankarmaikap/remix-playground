import type { Handle, MixInput, RemixNode } from "remix/component";

import { tableStyle, tableWrapperStyle } from "./public/table.ts";
import { focusRingStyle, visuallyHiddenStyle } from "./styles.ts";

export { tableStyle, tableWrapperStyle } from "./public/table.ts";

// One column definition replaces repeating a <th>, a data-label on every
// <td>, and :nth-child width CSS per page. String headers double as the
// stacked-layout label unless `label` overrides them; omit `label` for
// row-header columns. `width` rides on <col> (ignored when stacked), and
// declaring any `footer` renders a sticky <tfoot>.
export interface TableColumn<Row> {
  id: string;
  header: RemixNode;
  label?: string;
  rowHeader?: boolean;
  width?: string;
  align?: "start" | "center" | "end";
  cell: (row: Row) => RemixNode;
  footer?: RemixNode;
  /** Page-local css() layer composed onto this column's header and cells. */
  mix?: MixInput;
}

export interface TableProps<Row> {
  /** Accessible name, rendered as a (visually hidden) <caption>. */
  caption: string;
  showCaption?: boolean;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  /** Falls back to the row index when omitted. */
  rowId?: (row: Row) => string;
  /** Single spanning cell shown when `rows` is empty. */
  empty?: RemixNode;
  /** Overrides the shared default (`min(32rem, 70vh)`); e.g. "none" lets
   * the table grow with the page. */
  maxBlockSize?: string;
  /** Page-local css() layers composed after the shared styles. Prefer
   * column width/align/mix over :nth-child rules. */
  wrapperMix?: MixInput;
  tableMix?: MixInput;
}

// Server-rendered pages only: cell renderers are functions and cannot cross
// into a client entry (compose the mixins from ./public/table.ts there
// instead). No Table.Context — unlike Drawer/Menu, a table carries no
// cross-part state; add one only if sorting/selection ever needs it.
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
