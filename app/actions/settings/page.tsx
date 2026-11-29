import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { User } from "../../data/tables.ts";
import {
  detailRowStyle,
  detailsStyle,
  detailTermStyle,
  detailValueStyle,
  textStyle,
  theme,
} from "../../ui/styles.ts";
import { AppShell } from "../app-shell.tsx";

export interface SettingsPageProps {
  csrfToken: string;
  user: User;
}

export function SettingsPage(handle: Handle<SettingsPageProps>) {
  return () => {
    let { csrfToken, user } = handle.props;

    return (
      <AppShell
        title="Settings — Remix Playground"
        heading="Settings"
        intro="Your local account details."
        current="settings"
        csrfToken={csrfToken}
        user={user}
      >
        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Account</h2>
          <dl mix={detailsStyle}>
            <div mix={detailRowStyle}>
              <dt mix={detailTermStyle}>Name</dt>
              <dd mix={detailValueStyle}>{user.name}</dd>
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
        </section>
        <p mix={textStyle}>
          More preferences will appear here as they're added.
        </p>
      </AppShell>
    );
  };
}

const sectionStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["3"],
});

const sectionHeadingStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  lineHeight: theme.font.lineHeight.tight,
});
