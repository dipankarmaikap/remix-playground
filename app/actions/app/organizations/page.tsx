import type { Handle } from "remix/component";
import { css } from "remix/component";

import { roleLabel } from "../../../data/rbac.ts";
import { routes } from "../../../routes.ts";
import { Notice } from "../../../ui/notice.tsx";
import { PageHeader } from "../../../ui/page-header.tsx";
import { button } from "../../../ui/button.ts";
import {
  inlineFormStyle,
  listItemStyle,
  listStyle,
} from "../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../shell.tsx";
import { createOrganizationDrawerId } from "../public/create-organization-drawer.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type OrganizationsPageProps = PageProps;

export function OrganizationsPage(handle: Handle<OrganizationsPageProps>) {
  return () => {
    let props = handle.props;

    return (
      <AppShell
        {...props}
        current="organizations"
        title="Organizations — Remix Playground"
      >
        <PageHeader
          heading="Organizations"
          intro="Switch between the organizations you belong to, or create a new one."
        />
        <Notice notice={props.notice} />
        <ul mix={listStyle}>
          {props.organizations.map((organization) => (
            <li key={organization.id} mix={listItemStyle}>
              <span>
                <strong>{organization.name}</strong>
                <br />
                <small>{roleLabel(organization.role)}</small>
              </span>
              <form
                method="post"
                action={routes.app.organizations.switch.href()}
                mix={inlineFormStyle}
              >
                <input
                  type="hidden"
                  name="_csrf"
                  value={props.csrfToken}
                  autoComplete="off"
                />
                <input
                  type="hidden"
                  name="organizationId"
                  value={organization.id}
                  autoComplete="off"
                />
                <button
                  type="submit"
                  mix={button({ variant: "secondary", size: "sm" })}
                >
                  {organization.id === props.organization.id
                    ? "Active"
                    : "Switch to"}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <p mix={css({ margin: 0 })}>
          <button
            type="button"
            commandfor={createOrganizationDrawerId}
            command="show-modal"
            aria-haspopup="dialog"
            aria-controls={createOrganizationDrawerId}
            mix={button({ variant: "secondary", size: "sm" })}
          >
            Create an organization
          </button>
        </p>
      </AppShell>
    );
  };
}
