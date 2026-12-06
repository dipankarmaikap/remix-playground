import type { Handle } from "remix/component";
import { css } from "remix/component";

import { routes } from "../routes.ts";
import {
  controlBgActive,
  controlBgHover,
  focusRingStyle,
} from "./public/styles.ts";
import { theme } from "./public/theme.ts";

export interface SignOutFormProps {
  csrfToken: string;
}

const quietButtonStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["3"],
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["5"],
  inlineSize: "100%",
  font: "inherit",
  textAlign: "start",
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: "none",
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: controlBgHover,
  },
  "&:active": {
    background: controlBgActive,
  },
});

const iconStyle = css({
  flex: "none",
  pointerEvents: "none",
});

export function SignOutForm(handle: Handle<SignOutFormProps>) {
  return () => (
    <form method="post" action={routes.logout.href()}>
      <input
        type="hidden"
        name="_csrf"
        value={handle.props.csrfToken}
        autoComplete="off"
      />
      <button type="submit" mix={[quietButtonStyle, focusRingStyle]}>
        <svg
          aria-hidden="true"
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          mix={iconStyle}
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
        Sign out
      </button>
    </form>
  );
}
