import type { Handle } from "remix/component";
import { css } from "remix/component";

import { Notice } from "../../../../../ui/notice.tsx";
import { PageHeader } from "../../../../../ui/page-header.tsx";
import { textStyle, theme } from "../../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../../shell.tsx";
import { SettingsNav } from "../../settings-nav.tsx";
import { SecurityLayout } from "../layout.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type PasswordSettingsPageProps = PageProps;

const headingStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  letterSpacing: "-0.01em",
});

const sectionDescStyle = css({
  margin: `${theme.spacing["1.5"]} 0 0`,
  textWrap: "pretty",
});

export function PasswordSettingsPage(
  handle: Handle<PasswordSettingsPageProps>,
) {
  return () => {
    let props = handle.props;

    return (
      <AppShell
        {...props}
        current="settings"
        title="Password settings — Remix Playground"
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
          current="password"
        >
          <section aria-labelledby="password-heading">
            <h2 id="password-heading" mix={headingStyle}>
              Password
            </h2>
            <p mix={[sectionDescStyle, textStyle]}>
              Changing your password isn't available yet. This page will let you
              update it here once it's built.
            </p>
          </section>
        </SecurityLayout>
      </AppShell>
    );
  };
}
