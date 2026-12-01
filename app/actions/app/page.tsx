import type { Handle } from "remix/component";
import { css } from "remix/component";

import { routes } from "../../routes.ts";
import {
  detailRowStyle,
  detailsStyle,
  detailTermStyle,
  detailValueStyle,
  focusRingStyle,
  linkStyle,
  messageStyle,
} from "../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../app-shell.tsx";
import { FocusNotice } from "../public/focus-notice.tsx";

export type DashboardPageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export function DashboardPage(handle: Handle<DashboardPageProps>) {
  return () => {
    let { csrfToken, user, organization, notice, ...shell } = handle.props;

    return (
      <AppShell
        {...shell}
        user={user}
        organization={organization}
        title="Dashboard — Remix Playground"
        heading="Dashboard"
        intro={`Hello, ${user.name}. This page is only visible when you're signed in.`}
        current="dashboard"
        csrfToken={csrfToken}
      >
        {notice ? (
          <>
            <p
              role="status"
              data-flash-notice
              tabIndex={-1}
              data-tone="notice"
              mix={messageStyle}
            >
              {notice}
            </p>
            <FocusNotice />
          </>
        ) : null}
        <dl mix={detailsStyle}>
          <div mix={detailRowStyle}>
            <dt mix={detailTermStyle}>Organization</dt>
            <dd mix={detailValueStyle}>{organization.name}</dd>
          </div>
          <div mix={detailRowStyle}>
            <dt mix={detailTermStyle}>Email</dt>
            <dd mix={detailValueStyle}>{user.email}</dd>
          </div>
          <div mix={detailRowStyle}>
            <dt mix={detailTermStyle}>Member since</dt>
            <dd mix={detailValueStyle}>
              {new Date(user.created_at).toLocaleDateString()}
            </dd>
          </div>
        </dl>

        <p
          mix={css({
            margin: 0,
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
          })}
        >
          <a
            href={routes.app.settings.profile.href({
              organizationId: organization.id,
            })}
            mix={[linkStyle, focusRingStyle]}
          >
            Profile settings
          </a>
          <a href={routes.home.href()} mix={[linkStyle, focusRingStyle]}>
            Back home
          </a>
        </p>
      </AppShell>
    );
  };
}
