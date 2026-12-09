import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { Client } from "../../../../data/tables.ts";
import { routes } from "../../../../routes.ts";
import { button } from "../../../../ui/button.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import {
  sectionHeadingStyle,
  sectionStyle,
  theme,
} from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { ClientsTable } from "./clients-table.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type ClientsPageProps = PageProps & {
  clients: Client[];
  clientsTruncated?: boolean;
};

const headerStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing["3"],
});

const emptyStateStyle = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: theme.spacing["3"],
  paddingBlock: theme.spacing["6"],
  paddingInline: theme.spacing["5"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  textAlign: "center",
});

const emptyStateTextStyle = css({
  margin: 0,
  color: theme.color["gray-600"],
});

export function ClientsPage(handle: Handle<ClientsPageProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organization.id;
    let newClientHref = routes.app.clients.new.href({ organizationId });

    return (
      <AppShell {...props} current="clients" title="Clients — Remix Playground">
        <PageHeader
          heading="Clients"
          intro={`Clients in ${props.organization.name}.`}
        />
        <Notice notice={props.notice} />

        <section mix={sectionStyle}>
          <div mix={headerStyle}>
            <h2 mix={sectionHeadingStyle}>All clients</h2>
            {props.clients.length > 0 ? (
              <a
                href={newClientHref}
                mix={button({ variant: "secondary", size: "sm" })}
              >
                New client
              </a>
            ) : null}
          </div>
          {props.clients.length > 0 ? (
            <ClientsTable
              clients={props.clients}
              organizationId={organizationId}
              organizationName={props.organization.name}
              csrfToken={props.csrfToken}
              clientsTruncated={props.clientsTruncated}
            />
          ) : (
            <div mix={emptyStateStyle}>
              <p mix={emptyStateTextStyle}>
                No clients yet. Add your first client to get started.
              </p>
              <a href={newClientHref} mix={button()}>
                Add client
              </a>
            </div>
          )}
        </section>
      </AppShell>
    );
  };
}
