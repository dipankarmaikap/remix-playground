import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Session } from "remix/session";

/** The slice of request context the app controllers render with. */
export interface RenderContext {
  db: Database;
  session: Session;
  render: (node: RemixNode, init?: ResponseInit) => Response;
}
