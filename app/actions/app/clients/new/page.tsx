import type { Handle } from "remix/component";
import type { Issue } from "remix/data-schema";

import { routes } from "../../../../routes.ts";
import { Notice } from "../../../../ui/notice.tsx";
import { PageHeader } from "../../../../ui/page-header.tsx";
import { sectionStyle } from "../../../../ui/styles.ts";
import { AppShell, type AppShellProps } from "../../shell.tsx";
import { ClientForm, type ClientFormValues } from "../client-form.tsx";

type PageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export type ClientNewPageProps = PageProps & {
  values?: ClientFormValues;
  issues?: readonly Issue[];
  formError?: string;
};

export function ClientNewPage(handle: Handle<ClientNewPageProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organization.id;

    return (
      <AppShell
        {...props}
        current="clients"
        title="New client — Remix Playground"
      >
        <PageHeader
          heading="New client"
          intro={`Add a client to ${props.organization.name}.`}
        />
        <Notice notice={props.notice} />
        <section mix={sectionStyle}>
          <ClientForm
            action={routes.app.clients.create.href({ organizationId })}
            cancelHref={routes.app.clients.index.href({ organizationId })}
            csrfToken={props.csrfToken}
            submitLabel="Add client"
            values={props.values}
            issues={props.issues}
            formError={props.formError}
          />
        </section>
      </AppShell>
    );
  };
}
