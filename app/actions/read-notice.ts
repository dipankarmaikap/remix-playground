import type { Session } from "remix/session";

/** Read the one-shot flash notice set before a redirect. */
export function readNotice(session: Session): string | undefined {
  let value = session.get("notice");
  return typeof value === "string" ? value : undefined;
}
