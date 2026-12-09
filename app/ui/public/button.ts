import { attrs, createMixin, css } from "remix/component";

import { controlBgHover, focusRingStyle } from "./styles.ts";
import { theme } from "./theme.ts";

export interface ButtonOptions {
  /** Visual weight; defaults to "primary". "quiet" is the borderless text
   * action (e.g. a drawer's Cancel) used next to a primary button. */
  variant?: "primary" | "secondary" | "danger" | "quiet";
  /** "sm" is the compact size used in list rows; defaults to "md". */
  size?: "md" | "sm";
}

// Layers are split so the same recipe fits a <button> or an <a> without the
// cascade depending on mixin order. Each layer owns disjoint properties.
const baseStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: theme.spacing["2"],
  fontFamily: "inherit",
  fontSize: theme.font.controlSize,
  lineHeight: "inherit",
  textAlign: "center",
  textDecoration: "none",
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:disabled": { opacity: 0.65, cursor: "progress" },
  '&[aria-disabled="true"]': { opacity: 0.65, cursor: "not-allowed" },
});

const sizeStyles = {
  md: css({
    paddingBlock: theme.spacing["3"],
    paddingInline: theme.spacing["5"],
  }),
  sm: css({
    minBlockSize: theme.control["12"],
    paddingBlock: theme.spacing["2"],
    paddingInline: theme.spacing["3"],
  }),
};

const variantStyles = {
  primary: css({
    fontWeight: theme.font.weight.semibold,
    color: theme.color.white,
    background: theme.color["blue-600"],
    border: 0,
    "&:hover:not(:disabled)": { filter: "brightness(1.08)" },
  }),
  secondary: css({
    color: theme.color["gray-900"],
    background: theme.color.white,
    border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
    "&:hover:not(:disabled)": { background: controlBgHover },
  }),
  danger: css({
    color: theme.color["red-600"],
    background: theme.color.white,
    border: `${theme.border.width} solid ${theme.color["red-600"]}`,
    "&:hover:not(:disabled)": {
      background: `color-mix(in oklab, ${theme.color["red-600"]} 8%, ${theme.color.white})`,
    },
  }),
  // Borderless text action: quiet next to a primary button. No underline
  // on hover (that reads as a link, and this is a button) — a subtle
  // background tint is the hover affordance instead. Pair with size "sm"
  // (its padding/min size keep a comfortable pointer target even though
  // nothing is drawn around the label), and layer a small css() after it
  // for destructive tones (red text/tint on hover) instead of copying
  // this recipe.
  quiet: css({
    fontSize: theme.font.controlSize,
    color: theme.color["gray-900"],
    background: "transparent",
    border: 0,
    whiteSpace: "nowrap",
    "&:hover:not(:disabled)": {
      background: controlBgHover,
      // Explicit, even though the base layer already sets this: the hover
      // state must never pick up an underline from anywhere else.
      textDecoration: "none",
    },
  }),
};

const buttonMixin = createMixin<HTMLElement, [options: ButtonOptions]>(
  (handle, type) => {
    return (options) => [
      // A <button> without an explicit type submits the surrounding form; an
      // anchor cannot carry a type attribute, so only add it for buttons.
      type === "button" ? attrs({ type: "button" }) : null,
      baseStyle,
      sizeStyles[options.size ?? "md"],
      variantStyles[options.variant ?? "primary"],
      focusRingStyle,
    ];
  },
);

/**
 * Button recipe shared by `<button>` and `<a>`. Links keep their navigation
 * semantics; use them only when the click changes the URL.
 *
 * @example
 * <button type="submit" mix={button()}>Save</button>
 * <a href={cancelHref} mix={button({ variant: "secondary", size: "sm" })}>
 *   Cancel
 * </a>
 */
export function button(options: ButtonOptions = {}) {
  return buttonMixin(options);
}
