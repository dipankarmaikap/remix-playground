import { attrs, createMixin, css } from "remix/component";

import { controlBgHover, focusRingStyle } from "./styles.ts";
import { theme } from "./theme.ts";

export interface ButtonOptions {
  /** Visual weight; defaults to "primary". */
  variant?: "primary" | "secondary" | "danger";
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
