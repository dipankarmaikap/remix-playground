import { css } from "remix/component";

import { theme } from "./theme.ts";

// Imported by browser entries. Keep every local dependency of a browser module
// inside a public/ directory so the path itself declares that it is reachable.

// One rule for the shared focus indicator. It sets only `outline`, so it can
// sit alongside a control's own style in `mix` without competing with the
// control's other :focus-visible declarations.
export const focusRingStyle = css({
  "&:focus-visible": {
    outline: `${theme.ring.width} solid ${theme.ring.color}`,
    outlineOffset: theme.ring.offset,
  },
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

export const fieldStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["0.5"],
});

export const labelStyle = css({
  fontWeight: theme.font.weight.semibold,
  fontSize: theme.font.size.sm,
});

export const inputStyle = css({
  inlineSize: "100%",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["2"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  "&:focus-visible": { borderColor: theme.color["blue-600"] },
  '&[aria-invalid="true"]': { borderColor: theme.color["red-600"] },
});

export const textStyle = css({
  margin: 0,
  color: theme.color["gray-600"],
});
