import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { Client } from "../../../../data/tables.ts";
import { routes } from "../../../../routes.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import { sectionStyle } from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { ClientForm, type ClientFormValues } from "../client-form.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type ClientEditPageProps = PageProps & {
  client: Client;
  values?: ClientFormValues;
  issues?: readonly Issue[];
  formError?: string;
};

export function ClientEditPage(handle: Handle<ClientEditPageProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organization.id;

    return (
      <AppShell
        {...props}
        current="clients"
        title="Edit client — Remix Playground"
      >
        <PageHeader
          heading="Edit client"
          intro={`Update the details for ${props.client.name}.`}
        />
        <Notice notice={props.notice} />
        <section mix={sectionStyle}>
          <ClientForm
            action={routes.app.clients.update.href({
              organizationId,
              clientId: props.client.id,
            })}
            cancelHref={routes.app.clients.index.href({ organizationId })}
            csrfToken={props.csrfToken}
            submitLabel="Save client"
            method="PUT"
            values={
              props.values ?? {
                name: props.client.name,
                email: props.client.email,
              }
            }
            issues={props.issues}
            formError={props.formError}
          />
        </section>
      </AppShell>
    );
  };
}
