import type { Handle } from "remix/component";
import { css } from "remix/component";
import type { Issue } from "remix/data-schema";

import type { Client } from "../../../data/tables.ts";
import { routes } from "../../../routes.ts";
import { Notice } from "../../../ui/notice.tsx";
import { FormError } from "../../../ui/public/form-error.tsx";
import {
  buttonStyle,
  dangerButtonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  formStyle,
  inlineFormStyle,
  inputStyle,
  labelStyle,
  listItemStyle,
  listStyle,
  sectionHeadingStyle,
  sectionStyle,
  smallButtonStyle,
  textStyle,
  theme,
} from "../../../ui/styles.ts";
import { FocusError } from "../../public/focus-error.tsx";
import { AppShell, type AppShellProps } from "../shell.tsx";

type PageProps = Omit<AppShellProps, "current" | "heading"> & {
  notice?: string;
};

export type ClientsPageProps = PageProps & {
  clients: Client[];
  clientsTruncated?: boolean;
  values?: { name: string; email: string };
  issues?: readonly Issue[];
  formError?: string;
};

export type ClientEditPageProps = PageProps & {
  client: Client;
  values?: { name: string; email: string };
  issues?: readonly Issue[];
  formError?: string;
};

const emptyStateStyle = css({
  margin: 0,
  paddingBlock: theme.spacing["6"],
  paddingInline: theme.spacing["5"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  textAlign: "center",
});

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["2"],
});

interface ClientFieldsProps {
  values?: { name: string; email: string };
  issues?: readonly Issue[];
}

function ClientFields(handle: Handle<ClientFieldsProps>) {
  return () => {
    let { values, issues } = handle.props;
    let nameIssue = issues?.find((issue) => issue.path?.[0] === "name");
    let emailIssue = issues?.find((issue) => issue.path?.[0] === "email");

    return (
      <>
        <div mix={fieldStyle}>
          <label htmlFor="client-name" mix={labelStyle}>
            Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="client-name"
            name="name"
            type="text"
            autoComplete="off"
            required
            maxLength={80}
            defaultValue={values?.name}
            aria-invalid={nameIssue ? true : undefined}
            aria-describedby={nameIssue ? "client-name-error" : undefined}
            mix={[inputStyle, focusRingStyle]}
          />
          {nameIssue ? (
            <p id="client-name-error" mix={fieldErrorStyle}>
              {nameIssue.message}
            </p>
          ) : null}
        </div>
        <div mix={fieldStyle}>
          <label htmlFor="client-email" mix={labelStyle}>
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="client-email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            required
            maxLength={254}
            defaultValue={values?.email}
            aria-invalid={emailIssue ? true : undefined}
            aria-describedby={emailIssue ? "client-email-error" : undefined}
            mix={[inputStyle, focusRingStyle]}
          />
          {emailIssue ? (
            <p id="client-email-error" mix={fieldErrorStyle}>
              {emailIssue.message}
            </p>
          ) : null}
        </div>
      </>
    );
  };
}

export function ClientsPage(handle: Handle<ClientsPageProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organization.id;

    return (
      <AppShell
        {...props}
        current="clients"
        title="Clients — Remix Playground"
        heading="Clients"
        intro={`Clients in ${props.organization.name}.`}
      >
        <Notice notice={props.notice} />

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>All clients</h2>
          {props.clients.length > 0 ? (
            <ul mix={listStyle}>
              {props.clients.map((client) => (
                <li key={client.id} mix={listItemStyle}>
                  <span>
                    <strong>{client.name}</strong>
                    <br />
                    <small>{client.email}</small>
                  </span>
                  <div mix={actionsStyle}>
                    <a
                      href={routes.app.clients.edit.href({
                        organizationId,
                        clientId: client.id,
                      })}
                      mix={[smallButtonStyle, focusRingStyle]}
                    >
                      Edit
                    </a>
                    <form
                      method="post"
                      action={routes.app.clients.destroy.href({
                        organizationId,
                        clientId: client.id,
                      })}
                      mix={inlineFormStyle}
                    >
                      <input
                        type="hidden"
                        name="_method"
                        value="DELETE"
                        autoComplete="off"
                      />
                      <input
                        type="hidden"
                        name="_csrf"
                        value={props.csrfToken}
                        autoComplete="off"
                      />
                      <button
                        type="submit"
                        mix={[dangerButtonStyle, focusRingStyle]}
                      >
                        Remove
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p mix={emptyStateStyle}>
              No clients yet. Add the first one below.
            </p>
          )}
          {props.clientsTruncated ? (
            <p mix={textStyle}>
              Only the first {props.clients.length} clients (oldest first) are
              shown.
            </p>
          ) : null}
        </section>

        <section mix={sectionStyle}>
          <h2 mix={sectionHeadingStyle}>Add a client</h2>
          <form
            method="post"
            action={routes.app.clients.create.href({ organizationId })}
            mix={formStyle}
          >
            <input
              type="hidden"
              name="_csrf"
              value={props.csrfToken}
              autoComplete="off"
            />
            <FormError formError={props.formError} />
            <ClientFields values={props.values} issues={props.issues} />
            {props.issues?.length || props.formError ? <FocusError /> : null}
            <button type="submit" mix={[buttonStyle, focusRingStyle]}>
              Add client
            </button>
          </form>
        </section>
      </AppShell>
    );
  };
}

export function ClientEditPage(handle: Handle<ClientEditPageProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organization.id;

    return (
      <AppShell
        {...props}
        current="clients"
        title="Edit client — Remix Playground"
        heading="Edit client"
        intro={`Update the details for ${props.client.name}.`}
      >
        <Notice notice={props.notice} />
        <section mix={sectionStyle}>
          <form
            method="post"
            action={routes.app.clients.update.href({
              organizationId,
              clientId: props.client.id,
            })}
            mix={formStyle}
          >
            <input
              type="hidden"
              name="_method"
              value="PUT"
              autoComplete="off"
            />
            <input
              type="hidden"
              name="_csrf"
              value={props.csrfToken}
              autoComplete="off"
            />
            <FormError formError={props.formError} />
            <ClientFields
              values={
                props.values ?? {
                  name: props.client.name,
                  email: props.client.email,
                }
              }
              issues={props.issues}
            />
            {props.issues?.length || props.formError ? <FocusError /> : null}
            <div mix={actionsStyle}>
              <button type="submit" mix={[buttonStyle, focusRingStyle]}>
                Save client
              </button>
              <a
                href={routes.app.clients.index.href({ organizationId })}
                mix={[smallButtonStyle, focusRingStyle]}
              >
                Cancel
              </a>
            </div>
          </form>
        </section>
      </AppShell>
    );
  };
}
