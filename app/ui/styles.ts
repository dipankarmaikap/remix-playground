import { css } from "remix/component";

import { theme } from "./public/theme.ts";

// Styles used by browser entries live under public/. Re-exported here so
// server-rendered pages can share them without importing a browser entry.
export {
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
  messageStyle,
  textStyle,
  visuallyHiddenStyle,
} from "./public/styles.ts";
export { media, theme } from "./public/theme.ts";

export const formStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["5"],
});

export const linkStyle = css({
  color: theme.color["blue-600"],
  textUnderlineOffset: theme.font.underlineOffset,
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

// Avatar plus name/email identity row, shared by the members table and the
// profile account card. Each page picks its own name/email truncation.
export const identityStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["3"],
  minInlineSize: 0,
});

export const identityTextStyle = css({
  minInlineSize: 0,
});

export const sectionStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["3"],
});

export const sectionHeadingStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  lineHeight: theme.font.lineHeight.tight,
});

export const listStyle = css({
  margin: 0,
  padding: 0,
  listStyle: "none",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
});

export const listItemStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing["3"],
  padding: theme.spacing["3"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
});

export const inlineFormStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["2"],
});

// Wrapping row for a primary action beside its companion (Save/Cancel,
// page-header actions); the wider-gap sibling of inlineFormStyle.
export const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["3"],
});

export const checkboxStyle = css({
  inlineSize: "1.15rem",
  blockSize: "1.15rem",
  accentColor: theme.color["blue-600"],
});

export const checkboxLabelStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing["2"],
});
