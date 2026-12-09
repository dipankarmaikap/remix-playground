import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import { routes } from "../../../../routes.ts";
import { media, theme } from "../../../../ui/styles.ts";
import { SettingsSubNav } from "../settings-sub-nav.tsx";

interface OrganizationLayoutProps {
  organizationId: string;
  current: string;
  children?: RemixNode;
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

function SubNavIcon(handle: Handle<{ children?: RemixNode }>) {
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

/**
 * The two-column shell every Organization sub-page shares: the settings
 * sub-navigation rail beside the sub-page content. Sub-pages without a
 * route yet are listed without an href and render disabled.
 */
export function OrganizationLayout(handle: Handle<OrganizationLayoutProps>) {
  return () => {
    let { organizationId, current, children } = handle.props;

    return (
      <div mix={layoutStyle}>
        <SettingsSubNav
          heading="Organization"
          ariaLabel="Organization"
          current={current}
          items={[
            {
              id: "profile",
              label: "Profile",
              href: routes.app.settings.organization.profile.index.href({
                organizationId,
              }),
              icon: (
                <SubNavIcon>
                  <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                  <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                  <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                  <path d="M10 6h4M10 10h4M10 14h4M10 18h4" />
                </SubNavIcon>
              ),
            },
            {
              id: "preferences",
              label: "Preferences",
              href: routes.app.settings.organization.preferences.index.href({
                organizationId,
              }),
              icon: (
                <SubNavIcon>
                  <line x1="21" x2="14" y1="4" y2="4" />
                  <line x1="10" x2="3" y1="4" y2="4" />
                  <line x1="21" x2="12" y1="12" y2="12" />
                  <line x1="8" x2="3" y1="12" y2="12" />
                  <line x1="21" x2="16" y1="20" y2="20" />
                  <line x1="12" x2="3" y1="20" y2="20" />
                  <line x1="14" x2="14" y1="2" y2="6" />
                  <line x1="8" x2="8" y1="10" y2="14" />
                  <line x1="16" x2="16" y1="18" y2="22" />
                </SubNavIcon>
              ),
            },
          ]}
        />

        <div mix={contentStyle}>{children}</div>
      </div>
    );
  };
}
