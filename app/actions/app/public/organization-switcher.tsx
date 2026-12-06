import { clientEntry, css, on, type Handle } from "remix/component";

import { Select } from "../../../ui/public/select.tsx";
import { focusRingStyle } from "../../../ui/public/styles.ts";
import { media, theme } from "../../../ui/public/theme.ts";
import {
  CreateOrganizationDrawer,
  createOrganizationDrawerId,
  type CreateOrganizationDrawerState,
} from "./create-organization-drawer.tsx";

export interface OrganizationSwitcherProps {
  action: string;
  createAction: string;
  createOrganizationDrawer?: CreateOrganizationDrawerState;
  csrfToken: string;
  organizationId: string;
  organizations: { id: string; name: string }[];
}

const triggerId = "active-organization";
const menuId = "active-organization-menu";

const switcherStyle = css({
  minInlineSize: 0,
  // In the stacked top bar the switcher shares a row with sign-out; cap it so a
  // long organization name truncates instead of widening the page.
  [media.maxSm]: { maxInlineSize: "14rem" },
});

// The sidebar is narrow, so the active name truncates in the trigger instead of
// widening the column. The full names stay readable in the popover.
const nameStyle = css({
  minInlineSize: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const dividerStyle = css({
  border: 0,
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  marginBlock: theme.spacing["0.5"],
  marginInline: theme.spacing["2"],
});

// The create action sits outside the listbox so it is announced as a button
// that opens a dialog, not as a selectable organization. Its layout mirrors
// Select's option rows.
const createActionStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["2"],
  inlineSize: "100%",
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  textAlign: "start",
  color: theme.color["blue-600"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.sm,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
});

const plusStyle = css({
  flex: "none",
  inlineSize: "1rem",
  textAlign: "center",
});

// Each option is a real submit button for its organization, so choosing one
// posts the switch form immediately. The active organization is selected but
// inert, which prevents a redundant switch to the current workspace.
export const OrganizationSwitcher = clientEntry(
  import.meta.url,
  function OrganizationSwitcher(handle: Handle<OrganizationSwitcherProps>) {
    return () => {
      let props = handle.props;
      let active =
        props.organizations.find((item) => item.id === props.organizationId) ??
        props.organizations[0];

      return (
        <>
          <form method="post" action={props.action} mix={switcherStyle}>
            <input
              type="hidden"
              name="_csrf"
              value={props.csrfToken}
              autoComplete="off"
            />
            <Select.Context id={menuId} triggerId={triggerId}>
              <button
                aria-label="Switch organization"
                mix={[Select.trigger(), focusRingStyle]}
              >
                <span mix={nameStyle}>{active?.name}</span>
              </button>
              <Select.Portal>
                <div mix={Select.popover()}>
                  <div mix={Select.list()}>
                    {props.organizations.map((item) => {
                      let isActive = item.id === props.organizationId;
                      return (
                        <button
                          key={item.id}
                          type={isActive ? "button" : "submit"}
                          name={isActive ? undefined : "organizationId"}
                          value={isActive ? undefined : item.id}
                          aria-selected={isActive}
                          mix={[Select.item(), focusRingStyle]}
                        >
                          {item.name}
                        </button>
                      );
                    })}
                  </div>
                  <hr mix={dividerStyle} />
                  <button
                    type="button"
                    commandfor={createOrganizationDrawerId}
                    command="show-modal"
                    aria-haspopup="dialog"
                    aria-controls={createOrganizationDrawerId}
                    mix={[
                      createActionStyle,
                      focusRingStyle,
                      // The modal takes focus, but close the popover explicitly
                      // so it never lingers behind the dialog or after closing.
                      on("click", (event) => {
                        event.currentTarget.ownerDocument
                          .getElementById(menuId)
                          ?.hidePopover();
                      }),
                    ]}
                  >
                    <span aria-hidden="true" mix={plusStyle}>
                      +
                    </span>
                    New organization
                  </button>
                </div>
              </Select.Portal>
            </Select.Context>
          </form>

          <CreateOrganizationDrawer
            action={props.createAction}
            csrfToken={props.csrfToken}
            initiallyOpen={props.createOrganizationDrawer != null}
            name={props.createOrganizationDrawer?.name}
            nameError={props.createOrganizationDrawer?.nameError}
            returnFocusTo={triggerId}
          />
        </>
      );
    };
  },
);
