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

export const smallButtonStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
});

export const dangerButtonStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["red-600"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["red-600"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["red-600"]} 8%, ${theme.color.white})`,
  },
});

export const selectStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
});

export const radioStyle = css({
  inlineSize: "1.15rem",
  blockSize: "1.15rem",
  accentColor: theme.color["blue-600"],
});

export const radioLabelStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing["2"],
});

export const fieldsetStyle = css({
  margin: 0,
  padding: 0,
  border: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
});

export const legendStyle = css({
  padding: 0,
  fontWeight: theme.font.weight.semibold,
});
