import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { SessionSummary } from "../../../../../data/sessions.ts";
import { routes } from "../../../../../routes.ts";
import { formatDateTime } from "../../../../../utils/format-date.ts";
import { Notice } from "../../../../../ui/notice.tsx";
import { PageHeader } from "../../../../../ui/page-header.tsx";
import { button } from "../../../../../ui/button.ts";
import { theme } from "../../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../../shell.tsx";
import { SettingsNav } from "../../settings-nav.tsx";
import { SecurityLayout } from "../layout.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type SecuritySettingsPageProps = PageProps & {
  sessions: SessionSummary[];
};

const sectionHeadStyle = css({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: theme.spacing["4"],
  flexWrap: "wrap",
});

const sectionHeadTextStyle = css({
  flex: "1 1 24rem",
  maxInlineSize: "44rem",
  minInlineSize: 0,
});

const headingStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  letterSpacing: "-0.01em",
});

const sectionDescStyle = css({
  margin: `${theme.spacing["1.5"]} 0 0`,
  color: theme.color["gray-600"],
  textWrap: "pretty",
});

const sessionsListStyle = css({
  listStyle: "none",
  margin: `${theme.spacing["6"]} 0 0`,
  padding: 0,
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

// The current-session tint lives behind a data attribute selector in the
// same rule: mix classes do not have a reliable order-based precedence in
// the generated cascade.
const sessionRowStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["4"],
  padding: theme.spacing["4"],
  borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  "&:last-child": {
    borderBlockEndWidth: "0",
  },
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 3%, ${theme.color.white})`,
  },
  '&[data-current="true"]': {
    background: `color-mix(in oklab, ${theme.color["blue-600"]} 5%, ${theme.color.white})`,
    "&:hover": {
      background: `color-mix(in oklab, ${theme.color["blue-600"]} 7%, ${theme.color.white})`,
    },
  },
});

const deviceIconStyle = css({
  flex: "none",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "2.5rem",
  blockSize: "2.5rem",
  borderRadius: theme.radius.md,
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  color: theme.color["gray-600"],
});

const sessionTextStyle = css({
  display: "flex",
  flex: "1 1 auto",
  flexDirection: "column",
  gap: theme.spacing["0.5"],
  minInlineSize: 0,
});

const deviceLineStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["2"],
  minInlineSize: 0,
});

const deviceNameStyle = css({
  fontSize: theme.font.size.base,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
});

const badgeStyle = css({
  display: "inline-flex",
  paddingBlock: "1px",
  paddingInline: theme.spacing["1.5"],
  borderRadius: theme.radius.sm,
  background: `color-mix(in oklab, ${theme.color["blue-600"]} 12%, ${theme.color.white})`,
  color: theme.color["blue-600"],
  fontSize: theme.font.size.xs,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  whiteSpace: "nowrap",
});

const metaStyle = css({
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
  overflowWrap: "anywhere",
});

const currentLabelStyle = css({
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
  whiteSpace: "nowrap",
});

const dangerSectionStyle = css({
  marginBlockStart: "2.5rem",
  paddingBlockStart: theme.spacing["8"],
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

const dangerActionStyle = css({
  marginBlockStart: theme.spacing["4"],
});

function DeviceIcon(handle: Handle<{ kind: SessionSummary["kind"] }>) {
  return () =>
    handle.props.kind === "mobile" ? (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <path d="M12 18h.01" />
      </svg>
    ) : (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    );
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
          intro="Manage your security settings and active sessions."
        />
        <SettingsNav
          organizationId={props.organization.id}
          role={props.role}
          current="security"
        />
        <Notice notice={props.notice} />

        <SecurityLayout
          organizationId={props.organization.id}
          current="sessions"
        >
          <section aria-labelledby="sessions-heading">
            <div mix={sectionHeadStyle}>
              <div mix={sectionHeadTextStyle}>
                <h2 id="sessions-heading" mix={headingStyle}>
                  Active sessions
                </h2>
                <p mix={sectionDescStyle}>
                  Sessions are shared across all your organizations. Signing out
                  here revokes one immediately.
                </p>
              </div>

              {props.sessions.length > 1 ? (
                <form
                  method="post"
                  action={routes.app.settings.security.sessions.revokeOtherSessions.href(
                    {
                      organizationId: props.organization.id,
                    },
                  )}
                >
                  <input
                    type="hidden"
                    name="_csrf"
                    value={props.csrfToken}
                    autoComplete="off"
                  />
                  <button type="submit" mix={button({ variant: "secondary" })}>
                    Sign out other devices
                  </button>
                </form>
              ) : null}
            </div>

            <ul mix={sessionsListStyle}>
              {props.sessions.map((session) => (
                <li
                  key={session.id}
                  mix={sessionRowStyle}
                  data-current={session.current || undefined}
                >
                  <span mix={deviceIconStyle} aria-hidden="true">
                    <DeviceIcon kind={session.kind} />
                  </span>
                  <span mix={sessionTextStyle}>
                    <span
                      mix={deviceLineStyle}
                      title={session.userAgent ?? undefined}
                    >
                      <span mix={deviceNameStyle}>{session.device}</span>
                      {session.current ? (
                        <span mix={badgeStyle}>This device</span>
                      ) : null}
                    </span>
                    <span mix={metaStyle}>IP: {session.ip ?? "Unknown"}</span>
                    <span mix={metaStyle}>
                      Signed in {formatDateTime(session.createdAt)}
                    </span>
                    <span mix={metaStyle}>
                      Last active {formatDateTime(session.lastSeenAt)}
                    </span>
                  </span>

                  {session.current ? (
                    <span mix={currentLabelStyle}>Current session</span>
                  ) : (
                    <form
                      method="post"
                      action={routes.app.settings.security.sessions.revokeSession.href(
                        {
                          organizationId: props.organization.id,
                          sessionId: session.id,
                        },
                      )}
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

          <section aria-labelledby="danger-heading" mix={dangerSectionStyle}>
            <h2 id="danger-heading" mix={headingStyle}>
              Sign out everywhere
            </h2>
            <p mix={sectionDescStyle}>
              End every session for your account, including this browser. You
              will need to sign in again.
            </p>
            <form
              method="post"
              action={routes.app.settings.security.sessions.revokeAllSessions.href(
                {
                  organizationId: props.organization.id,
                },
              )}
              mix={dangerActionStyle}
            >
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              <button type="submit" mix={button({ variant: "danger" })}>
                Sign out everywhere
              </button>
            </form>
          </section>
        </SecurityLayout>
      </AppShell>
    );
  };
}
