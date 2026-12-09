import type { Handle } from "remix/component";
import { css } from "remix/component";

import { Notice } from "../../../../../ui/notice.tsx";
import { PageHeader } from "../../../../../ui/page-header.tsx";
import { textStyle, theme } from "../../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../../shell.tsx";
import { SettingsNav } from "../../settings-nav.tsx";
import { OrganizationLayout } from "../layout.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type OrganizationPreferencesPageProps = PageProps;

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

export function OrganizationPreferencesPage(
  handle: Handle<OrganizationPreferencesPageProps>,
) {
  return () => {
    let props = handle.props;

    return (
      <AppShell
        {...props}
        current="settings"
        title="Organization preferences — Remix Playground"
      >
        <PageHeader
          heading="Settings"
          intro={`Settings for ${props.organization.name}.`}
        />
        <SettingsNav
          organizationId={props.organization.id}
          role={props.role}
          current="organization"
        />
        <Notice notice={props.notice} />

        <OrganizationLayout
          organizationId={props.organization.id}
          current="preferences"
        >
          <section aria-labelledby="preferences-heading">
            <h2 id="preferences-heading" mix={headingStyle}>
              Preferences
            </h2>
            <p mix={[sectionDescStyle, textStyle]}>
              Organization preferences aren't available yet. This page will let
              you set them here once it's built.
            </p>
          </section>
        </OrganizationLayout>
      </AppShell>
    );
  };
}
