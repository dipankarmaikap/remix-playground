import type { Handle } from "remix/component";
import { css } from "remix/component";

import { routes } from "../routes.ts";
import { focusRingStyle, theme } from "./styles.ts";

export interface SignOutFormProps {
  csrfToken: string;
}

const quietButtonStyle = css({
  minHeight: theme.control["12"],
  paddingBlock: theme.spacing["1.5"],
  paddingInline: theme.spacing["5"],
  font: "inherit",
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
    borderColor: theme.color["gray-600"],
  },
  "&:active": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 12%, ${theme.color.white})`,
    borderColor: theme.color["gray-600"],
  },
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
        Sign out
      </button>
    </form>
  );
}
