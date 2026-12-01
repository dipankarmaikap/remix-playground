import type { Handle } from "remix/component";
import { css } from "remix/component";

import { roleLabel } from "../../../data/rbac.ts";
import { routes } from "../../../routes.ts";
import { Notice } from "../../../ui/notice.tsx";
import {
  focusRingStyle,
  inlineFormStyle,
  linkStyle,
  listItemStyle,
  listStyle,
  smallButtonStyle,
} from "../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../shell.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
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
        heading="Organizations"
        intro="Switch between the organizations you belong to, or create a new one."
      >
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
                <button type="submit" mix={[smallButtonStyle, focusRingStyle]}>
                  {organization.id === props.organization.id
                    ? "Active"
                    : "Switch to"}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <p mix={css({ margin: 0 })}>
          <a
            href={routes.app.organizations.new.index.href()}
            mix={[linkStyle, focusRingStyle]}
          >
            Create an organization
          </a>
        </p>
      </AppShell>
    );
  };
}
