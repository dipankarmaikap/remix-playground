import type { Handle } from "remix/component";

import { FocusNotice } from "../actions/public/focus-notice.tsx";
import { messageStyle } from "./styles.ts";

export interface NoticeProps {
  notice?: string;
}

export function Notice(handle: Handle<NoticeProps>) {
  return () => {
    let { notice } = handle.props;
    if (!notice) return null;

    return (
      <>
        <p
          role="status"
          data-flash-notice
          tabIndex={-1}
          data-tone="notice"
          mix={messageStyle}
        >
          {notice}
        </p>
        <FocusNotice />
      </>
    );
  };
}
