import type { Handle } from "remix/component";
import { css } from "remix/component";

import { routes } from "../../../routes.ts";
import { formatDate } from "../../../utils/format-date.ts";
import {
  detailRowStyle,
  detailsStyle,
  detailTermStyle,
  detailValueStyle,
  focusRingStyle,
  linkStyle,
} from "../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../shell.tsx";
import { Notice } from "../../../ui/notice.tsx";
import { PageHeader } from "../../../ui/page-header.tsx";

export type DashboardPageProps = Omit<AppShellProps, "current"> & {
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
        current="dashboard"
        csrfToken={csrfToken}
      >
        <PageHeader
          heading="Dashboard"
          intro={`Hello, ${user.name}. This page is only visible when you're signed in.`}
        />
        <Notice notice={notice} />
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
            <dd mix={detailValueStyle}>{formatDate(user.created_at)}</dd>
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
            href={routes.app.settings.profile.index.href({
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
