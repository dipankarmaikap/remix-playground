import { createMixin, css } from "remix/component";

import { theme } from "./theme.ts";

export interface AvatarOptions {
  /** Diameter; defaults to "md". Sizes step the initials type with the circle. */
  size?: "xs" | "sm" | "md" | "lg";
}

// Layers are split so size resets stay inside one generated class set,
// mirroring the button recipe in button.ts.
const baseStyle = css({
  flex: "none",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "50%",
  background: `color-mix(in oklab, ${theme.color["blue-600"]} 16%, ${theme.color.white})`,
  color: theme.color["blue-600"],
  fontWeight: theme.font.weight.semibold,
});

const sizeStyles = {
  xs: css({
    inlineSize: "1.75rem",
    blockSize: "1.75rem",
    fontSize: theme.font.size.xs,
  }),
  sm: css({
    inlineSize: "2.5rem",
    blockSize: "2.5rem",
    fontSize: theme.font.size.xs,
  }),
  md: css({
    inlineSize: theme.control["12"],
    blockSize: theme.control["12"],
    fontSize: theme.font.size.sm,
  }),
  lg: css({
    inlineSize: "4rem",
    blockSize: "4rem",
    fontSize: theme.font.size.base,
  }),
};

const avatarMixin = createMixin<HTMLElement, [options: AvatarOptions]>(() => {
  return (options) => [baseStyle, sizeStyles[options.size ?? "md"]];
});

/**
 * Initials-in-a-circle recipe for any element. The element keeps its own
 * semantics; pair it with `initials()` for the text, and `aria-hidden`
 * when the person's name is already rendered beside it.
 *
 * @example
 * <span mix={avatar({ size: "sm" })} aria-hidden="true">
 *   {initials(member.name)}
 * </span>
 */
export function avatar(options: AvatarOptions = {}) {
  return avatarMixin(options);
}

/** Up to two uppercase initials from a display name; "?" when there is none. */
export function initials(name: string): string {
  let parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 0
    ? parts
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "?";
}
