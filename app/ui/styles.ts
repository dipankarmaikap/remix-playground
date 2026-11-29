import { css } from "remix/component";

import { theme } from "./public/theme.ts";

// Styles used by browser entries live under public/. Re-exported here so
// server-rendered pages can share them without importing a browser entry.
export {
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
  textStyle,
} from "./public/styles.ts";
export { media, theme } from "./public/theme.ts";

export const formStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["5"],
});

export const buttonStyle = css({
  minHeight: theme.control["12"],
  paddingBlock: theme.spacing["3"],
  paddingInline: theme.spacing["5"],
  font: "inherit",
  fontWeight: theme.font.weight.semibold,
  fontSize: theme.font.controlSize,
  color: theme.color.white,
  background: theme.color["blue-600"],
  border: 0,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": { filter: "brightness(1.08)" },
});

export const linkStyle = css({
  color: theme.color["blue-600"],
  textUnderlineOffset: theme.font.underlineOffset,
});

// Form-level messages share one shape; `data-tone` selects the semantic color
// instead of maintaining two nearly identical generated rules. currentColor
// keeps the border in sync with the tone without a second declaration.
export const messageStyle = css({
  margin: 0,
  paddingBlock: theme.spacing["3"],
  paddingInline: theme.spacing["3"],
  borderRadius: theme.radius.md,
  border: `${theme.border.width} solid currentColor`,
  background: theme.color.white,
  '&[data-tone="error"]': { color: theme.color["red-600"] },
  '&[data-tone="notice"]': { color: theme.color["blue-600"] },
});

export const fieldErrorStyle = css({
  margin: 0,
  color: theme.color["red-600"],
  fontSize: theme.font.size.xs,
});

export const detailsStyle = css({
  margin: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["3"],
});

export const detailRowStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["0.5"],
  padding: theme.spacing["3"],
  borderRadius: theme.radius.md,
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
});

export const detailTermStyle = css({
  margin: 0,
  fontSize: theme.font.size.xs,
  color: theme.color["gray-600"],
});

export const detailValueStyle = css({
  margin: 0,
  overflowWrap: "anywhere",
});
