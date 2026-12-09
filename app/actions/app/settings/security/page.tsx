import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { SessionSummary } from "../../../../data/sessions.ts";
import { routes } from "../../../../routes.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import { button } from "../../../../ui/button.ts";
import {
  listItemStyle,
  listStyle,
  sectionHeadingStyle,
  sectionStyle,
  textStyle,
  theme,
} from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { SettingsNav } from "../settings-nav.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type SecuritySettingsPageProps = PageProps & {
  sessions: SessionSummary[];
};

const sessionDetailsStyle = css({
  display: "grid",
  gap: theme.spacing["1.5"],
  minInlineSize: 0,
});

const sessionHeadingStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["2"],
});

const badgeStyle = css({
  display: "inline-block",
  paddingBlock: theme.spacing["0.5"],
  paddingInline: theme.spacing["2"],
  borderRadius: theme.radius.sm,
  background: theme.color["gray-100"],
  fontSize: theme.font.size.xs,
  fontWeight: theme.font.weight.semibold,
});

const metaStyle = css({
  margin: 0,
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
  overflowWrap: "anywhere",
});

function formatDate(value: string): string {
  let date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export function SecuritySettingsPage(
  handle: Handle<SecuritySettingsPageProps>,
) {
  return () => {
    let props = handle.props;

    return (
      <AppShell
        {...props}
        current="settings"
        title="Security settings — Remix Playground"
      >
        <PageHeader
          heading="Settings"
          intro="Review where your account is signed in and end sessions you don't recognize."
        />
        <SettingsNav
          organizationId={props.organization.id}
          role={props.role}
          current="security"
        />
        <Notice notice={props.notice} />

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Active sessions</h2>
          <p mix={textStyle}>
            Each signed-in browser has its own session, and sessions are shared
            across all your organizations. Signing out here revokes that session
            on the server immediately.
          </p>

          {props.sessions.length > 1 ? (
            <form
              method="post"
              action={routes.app.settings.security.revokeOtherSessions.href({
                organizationId: props.organization.id,
              })}
            >
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              <button
                type="submit"
                mix={button({ variant: "secondary", size: "sm" })}
              >
                Sign out other devices
              </button>
            </form>
          ) : null}

          <ul mix={listStyle}>
            {props.sessions.map((session) => (
              <li key={session.id} mix={listItemStyle}>
                <span mix={sessionDetailsStyle}>
                  <span
                    mix={sessionHeadingStyle}
                    title={session.userAgent ?? undefined}
                  >
                    <strong>{session.device}</strong>
                    {session.current ? (
                      <span mix={badgeStyle}>This device</span>
                    ) : null}
                  </span>
                  <span mix={metaStyle}>IP: {session.ip ?? "Unknown"}</span>
                  <span mix={metaStyle}>
                    Signed in {formatDate(session.createdAt)} · Last active{" "}
                    {formatDate(session.lastSeenAt)}
                  </span>
                </span>

                {session.current ? (
                  <span mix={metaStyle}>Current session</span>
                ) : (
                  <form
                    method="post"
                    action={routes.app.settings.security.revokeSession.href({
                      organizationId: props.organization.id,
                      sessionId: session.id,
                    })}
                  >
                    <input
                      type="hidden"
                      name="_csrf"
                      value={props.csrfToken}
                      autoComplete="off"
                    />
                    <button
                      type="submit"
                      aria-label={`Sign out session from ${session.device}`}
                      mix={button({ variant: "secondary", size: "sm" })}
                    >
                      Sign out
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Sign out everywhere</h2>
          <p mix={textStyle}>
            End every session for your account, including this browser. You will
            need to sign in again.
          </p>
          <form
            method="post"
            action={routes.app.settings.security.revokeAllSessions.href({
              organizationId: props.organization.id,
            })}
          >
            <input
              type="hidden"
              name="_csrf"
              value={props.csrfToken}
              autoComplete="off"
            />
            <button
              type="submit"
              mix={button({ variant: "danger", size: "sm" })}
            >
              Sign out everywhere
            </button>
          </form>
        </section>
      </AppShell>
    );
  };
}
