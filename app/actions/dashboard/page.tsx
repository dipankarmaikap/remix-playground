import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { User } from "../../data/tables.ts";
import { routes } from "../../routes.ts";
import {
  detailRowStyle,
  detailsStyle,
  detailTermStyle,
  detailValueStyle,
  focusRingStyle,
  linkStyle,
} from "../../ui/styles.ts";
import { AppShell } from "../app-shell.tsx";

export interface DashboardPageProps {
  csrfToken: string;
  user: User;
}

export function DashboardPage(handle: Handle<DashboardPageProps>) {
  return () => {
    let { csrfToken, user } = handle.props;

    return (
      <AppShell
        title="Dashboard — Remix Playground"
        heading="Dashboard"
        intro={`Hello, ${user.name}. This page is only visible when you're signed in.`}
        current="dashboard"
        csrfToken={csrfToken}
        user={user}
      >
        <dl mix={detailsStyle}>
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

        <p mix={css({ margin: 0 })}>
          <a href={routes.home.href()} mix={[linkStyle, focusRingStyle]}>
            Back home
          </a>
        </p>
      </AppShell>
    );
  };
}
