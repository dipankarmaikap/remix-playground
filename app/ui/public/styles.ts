import { css } from "remix/component";

import { theme } from "./theme.ts";

// Imported by browser entries. Keep every local dependency of a browser module
// inside a public/ directory so the path itself declares that it is reachable.

export const controlBgHover = `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`;
export const controlBgActive = `color-mix(in oklab, ${theme.color["gray-900"]} 12%, ${theme.color.white})`;

// One rule for the shared focus indicator. It sets only `outline`, so it can
// sit alongside a control's own style in `mix` without competing with the
// control's other :focus-visible declarations.
export const focusRingStyle = css({
  "&:focus-visible": {
    outline: `${theme.ring.width} solid ${theme.ring.color}`,
    outlineOffset: theme.ring.offset,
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
  minBlockSize: theme.control["12"],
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

export const fieldErrorStyle = css({
  margin: 0,
  color: theme.color["red-600"],
  fontSize: theme.font.size.xs,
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

export const textStyle = css({
  margin: 0,
  color: theme.color["gray-600"],
});

// Visually hidden but available to assistive technology (the classic 1px
// clipping recipe). The app shell's skip link is a focus-reveal variant of
// this (position: fixed, shown on focus) and keeps its own rule.
export const visuallyHiddenStyle = css({
  position: "absolute",
  inlineSize: "1px",
  blockSize: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
});
