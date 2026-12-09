import type { Handle, MixInput, RemixNode } from "remix/component";

import { tableStyle, tableWrapperStyle } from "./public/table.ts";
import { focusRingStyle, visuallyHiddenStyle } from "./styles.ts";

export { tableStyle, tableWrapperStyle } from "./public/table.ts";

export interface TableProps {
  /** Accessible name for the table, rendered as a visually hidden
   * <caption> and used to label the scroll wrapper region. */
  caption: string;
  /** Page-local css() layer for the scroll wrapper (e.g. its top margin),
   * composed after the shared wrapper style. */
  wrapperMix?: MixInput;
  /** Page-local css() layer for the <table> (column widths/alignment),
   * composed after the shared table style. */
  tableMix?: MixInput;
  children?: RemixNode;
}

/**
 * Shared data-table scaffold for server-rendered pages: the
 * keyboard-scrollable region wrapper and semantic table from
 * ./public/table.ts, with the wrapper's aria-labelledby wired to the
 * caption id (the one piece of cross-element coordination a table has,
 * linked via handle.id the way Drawer links its title/description ids).
 * Pages supply their own <thead>/<tbody> rows as children.
 *
 * There is deliberately no Table.Context like Drawer/Menu have: those
 * coordinate open/close/focus state across parts, and a table carries no
 * such state. If sorting or selection ever needs cross-part state, that
 * is the point to add a Context. Client entries that need a table can
 * skip this component and compose tableWrapperStyle/tableStyle from
 * ./public/table.ts directly.
 */
export function Table(handle: Handle<TableProps>) {
  let captionId = `${handle.id}-caption`;

  return () => {
    let { caption, children, tableMix, wrapperMix } = handle.props;

    return (
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        mix={[tableWrapperStyle, wrapperMix, focusRingStyle]}
      >
        <table mix={[tableStyle, tableMix]}>
          <caption id={captionId} mix={visuallyHiddenStyle}>
            {caption}
          </caption>
          {children}
        </table>
      </div>
    );
  };
}
