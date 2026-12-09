import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import { controlBgHover } from "../../../ui/public/styles.ts";
import {
  focusRingStyle,
  media,
  theme,
  visuallyHiddenStyle,
} from "../../../ui/styles.ts";

export interface SettingsSubNavItem {
  id: string;
  label: string;
  /** Omit for a sub-page that has no route yet; it renders disabled. */
  href?: string;
  icon: RemixNode;
}

interface SettingsSubNavProps {
  heading: string;
  ariaLabel: string;
  current: string;
  items: readonly SettingsSubNavItem[];
}

const headingStyle = css({
  margin: `0 0 ${theme.spacing["3"]}`,
  fontSize: theme.font.size.xs,
  fontWeight: theme.font.weight.semibold,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: theme.color["gray-600"],
});

// On narrow screens the vertical rail collapses into a wrapping row under
// the settings tabs, mirroring the app sidebar's own breakpoint behavior.
const listStyle = css({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
  [media.maxLg]: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
});

const itemStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["3"],
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  color: theme.color["gray-900"],
  fontSize: theme.font.size.base,
  lineHeight: theme.font.lineHeight.normal,
  textDecoration: "none",
  borderRadius: theme.radius.md,
});

// The current sub-page state lives in one rule behind a selector: mix classes
// do not have a reliable order-based precedence in the generated cascade.
const linkStyle = css({
  "&:hover": {
    background: controlBgHover,
  },
  '&[aria-current="page"]': {
    fontWeight: theme.font.weight.semibold,
    background: `color-mix(in oklab, ${theme.color["gray-500"]} 10%, ${theme.color.white})`,
  },
  [media.forcedColors]: {
    '&[aria-current="page"]': {
      color: "CanvasText",
      background: "Canvas",
    },
  },
});

// A not-yet-built sub-page: muted and inert, with a visually hidden suffix
// so assistive tech announces why it cannot be opened.
const disabledItemStyle = css({
  color: theme.color["gray-600"],
  cursor: "not-allowed",
});

const iconStyle = css({
  flex: "none",
  display: "inline-flex",
  inlineSize: "1em",
  blockSize: "1em",
});

export function SettingsSubNav(handle: Handle<SettingsSubNavProps>) {
  return () => {
    let { heading, ariaLabel, current, items } = handle.props;

    return (
      <aside>
        <h2 mix={headingStyle}>{heading}</h2>
        <nav aria-label={ariaLabel}>
          <ul mix={listStyle}>
            {items.map((item) => (
              <li key={item.id}>
                {item.href ? (
                  <a
                    href={item.href}
                    aria-current={current === item.id ? "page" : undefined}
                    mix={[itemStyle, linkStyle, focusRingStyle]}
                  >
                    <span mix={iconStyle} aria-hidden="true">
                      {item.icon}
                    </span>
                    {item.label}
                  </a>
                ) : (
                  <span mix={[itemStyle, disabledItemStyle]}>
                    <span mix={iconStyle} aria-hidden="true">
                      {item.icon}
                    </span>
                    {item.label}
                    <span mix={visuallyHiddenStyle}> (coming soon)</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    );
  };
}
