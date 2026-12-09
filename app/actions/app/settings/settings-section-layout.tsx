import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import { media, theme } from "../../../ui/styles.ts";
import {
  SettingsSubNav,
  type SettingsSubNavItem,
} from "./settings-sub-nav.tsx";

export interface SettingsLayoutProps {
  organizationId: string;
  current: string;
  children?: RemixNode;
}

interface SettingsSectionLayoutProps extends Omit<
  SettingsLayoutProps,
  "organizationId"
> {
  heading: string;
  ariaLabel: string;
  items: readonly SettingsSubNavItem[];
}

const layoutStyle = css({
  display: "grid",
  gridTemplateColumns: "16rem minmax(0, 1fr)",
  gap: "2.5rem",
  marginBlockStart: theme.spacing["8"],
  [media.maxLg]: {
    gridTemplateColumns: "1fr",
    gap: theme.spacing["8"],
  },
});

const contentStyle = css({
  minInlineSize: 0,
});

export function SubNavIcon(handle: Handle<{ children?: RemixNode }>) {
  return () => (
    <svg
      aria-hidden="true"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {handle.props.children}
    </svg>
  );
}

// Two-column shell shared by the Security and Organization settings sections:
// the sub-navigation rail beside the sub-page content. Items without an href
// render disabled (see SettingsSubNavItem in ./settings-sub-nav.tsx).
export function SettingsSectionLayout(
  handle: Handle<SettingsSectionLayoutProps>,
) {
  return () => {
    let { heading, ariaLabel, current, items, children } = handle.props;

    return (
      <div mix={layoutStyle}>
        <SettingsSubNav
          heading={heading}
          ariaLabel={ariaLabel}
          current={current}
          items={items}
        />
        <div mix={contentStyle}>{children}</div>
      </div>
    );
  };
}
