import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { Client } from "../../../../data/tables.ts";
import { routes } from "../../../../routes.ts";
import { button } from "../../../../ui/button.ts";
import {
  inlineFormStyle,
  textStyle,
  theme,
  visuallyHiddenStyle,
} from "../../../../ui/styles.ts";
import { Table, type TableColumn } from "../../../../ui/table.tsx";

export interface ClientsTableProps {
  clients: Client[];
  organizationId: string;
  organizationName: string;
  csrfToken: string;
  clientsTruncated?: boolean;
}

// Clients-only layers for the shared <Table> scaffold (ui/table.tsx), like
// the members table: the scaffold owns widths/alignment/stacked labels;
// this component owns the wrapper margin and its cell content.
const clientsTableWrapperStyle = css({
  marginBlockStart: theme.spacing["3"],
});

const clientCellStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["0.5"],
  minInlineSize: 0,
});

const clientEmailStyle = css({
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
  overflowWrap: "anywhere",
});

const clientActionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: theme.spacing["2"],
});

/**
 * The clients data table: column definitions plus the shared <Table>
 * scaffold, including the truncation note shown under the table. The page
 * owns the section heading and the empty state shown when there are no
 * clients at all.
 */
export function ClientsTable(handle: Handle<ClientsTableProps>) {
  return () => {
    let props = handle.props;
    let organizationId = props.organizationId;

    let columns: TableColumn<Client>[] = [
      {
        id: "client",
        header: "Client",
        rowHeader: true,
        width: "70%",
        cell: (client) => (
          <span mix={clientCellStyle}>
            <strong>{client.name}</strong>
            <span mix={clientEmailStyle}>{client.email}</span>
          </span>
        ),
      },
      {
        id: "actions",
        header: <span mix={visuallyHiddenStyle}>Actions</span>,
        label: "Actions",
        width: "30%",
        align: "end",
        cell: (client) => (
          <div mix={clientActionsStyle}>
            <a
              href={routes.app.clients.edit.href({
                organizationId,
                clientId: client.id,
              })}
              mix={button({ variant: "secondary", size: "sm" })}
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
                mix={button({ variant: "danger", size: "sm" })}
              >
                Remove
              </button>
            </form>
          </div>
        ),
      },
    ];

    return (
      <>
        <Table
          caption={`Clients in ${props.organizationName}`}
          columns={columns}
          rows={props.clients}
          rowId={(client) => client.id}
          wrapperMix={clientsTableWrapperStyle}
        />
        {props.clientsTruncated ? (
          <p mix={textStyle}>
            Only the first {props.clients.length} clients (oldest first) are
            shown.
          </p>
        ) : null}
      </>
    );
  };
}
