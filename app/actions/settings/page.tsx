import type { Handle } from "remix/component";
import { css } from "remix/component";

import {
  detailRowStyle,
  detailsStyle,
  detailTermStyle,
  detailValueStyle,
  textStyle,
  theme,
} from "../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../app-shell.tsx";

export type SettingsPageProps = Omit<AppShellProps, "current" | "heading">;

export function SettingsPage(handle: Handle<SettingsPageProps>) {
  return () => {
    let { csrfToken, user, organization } = handle.props;

    return (
      <AppShell
        {...handle.props}
        title="Settings — Remix Playground"
        heading="Settings"
        intro="Your local account and active organization."
        current="settings"
        csrfToken={csrfToken}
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
        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Active organization</h2>
          <dl mix={detailsStyle}>
            <div mix={detailRowStyle}>
              <dt mix={detailTermStyle}>Name</dt>
              <dd mix={detailValueStyle}>{organization.name}</dd>
            </div>
            <div mix={detailRowStyle}>
              <dt mix={detailTermStyle}>Slug</dt>
              <dd mix={detailValueStyle}>{organization.slug}</dd>
            </div>
          </dl>
        </section>
        <p mix={textStyle}>
          Organization settings are available from the Organizations page.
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
