import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import { routes } from "../../../../routes.ts";
import { media, theme } from "../../../../ui/styles.ts";
import { SettingsSubNav } from "../settings-sub-nav.tsx";

interface SecurityLayoutProps {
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
 * The two-column shell every Security sub-page shares: the settings
 * sub-navigation rail beside the sub-page content. Sub-pages without a
 * route yet are listed without an href and render disabled.
 */
export function SecurityLayout(handle: Handle<SecurityLayoutProps>) {
  return () => {
    let { organizationId, current, children } = handle.props;

    return (
      <div mix={layoutStyle}>
        <SettingsSubNav
          heading="Security"
          ariaLabel="Security"
          current={current}
          items={[
            {
              id: "sessions",
              label: "Sessions",
              href: routes.app.settings.security.sessions.index.href({
                organizationId,
              }),
              icon: (
                <SubNavIcon>
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <path d="M8 21h8M12 17v4" />
                </SubNavIcon>
              ),
            },
            {
              id: "password",
              label: "Password",
              href: routes.app.settings.security.password.index.href({
                organizationId,
              }),
              icon: (
                <SubNavIcon>
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </SubNavIcon>
              ),
            },
            {
              id: "two-factor",
              label: "Two-factor authentication",
              icon: (
                <SubNavIcon>
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                  <path d="m9 12 2 2 4-4" />
                </SubNavIcon>
              ),
            },
            {
              id: "recovery-codes",
              label: "Recovery codes",
              icon: (
                <SubNavIcon>
                  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                  <path d="M13 5v2M13 11v2M13 17v2" />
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
