import { clientEntry, css, type Handle } from "remix/component";

import { Drawer } from "../../../../../ui/public/drawer.tsx";
import { Menu } from "../../../../../ui/public/menu.tsx";
import { button } from "../../../../../ui/public/button.ts";
import {
  controlBgHover,
  focusRingStyle,
} from "../../../../../ui/public/styles.ts";
import { media, theme } from "../../../../../ui/public/theme.ts";
import { EditRoleDrawer } from "./edit-role-drawer.tsx";

export interface MemberActionsProps {
  memberId: string;
  memberName: string;
  role: string;
  roleLabel: string;
  csrfToken: string;
  roleAction: string;
  removeAction: string;
  canAssignOwner: boolean;
}

const triggerStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "2rem",
  blockSize: "2rem",
  padding: 0,
  color: theme.color["gray-600"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.sm,
  font: "inherit",
  fontSize: theme.font.size.lg,
  lineHeight: theme.font.lineHeight.tight,
  cursor: "pointer",
  "&:hover, &[aria-expanded='true']": {
    color: theme.color["gray-900"],
    background: controlBgHover,
  },
  [media.pointerCoarse]: {
    inlineSize: theme.control["12"],
    blockSize: theme.control["12"],
  },
});

const removeItemStyle = css({
  color: theme.color["red-600"],
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["red-600"]} 8%, ${theme.color.white})`,
  },
});

export const MemberActions = clientEntry(
  import.meta.url,
  function MemberActions(handle: Handle<MemberActionsProps>) {
    return () => {
      let props = handle.props;
      let triggerId = `${props.memberId}-actions-button`;
      let menuId = `${props.memberId}-actions-menu`;
      let drawerId = `${props.memberId}-role-drawer`;
      let removeDrawerId = `${props.memberId}-remove-drawer`;

      return (
        <>
          <Menu.Context id={menuId} triggerId={triggerId}>
            <button
              type="button"
              aria-label={`Manage ${props.memberName}`}
              mix={[Menu.trigger(), triggerStyle, focusRingStyle]}
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <circle cx="12" cy="5" r="1.6" />
                <circle cx="12" cy="12" r="1.6" />
                <circle cx="12" cy="19" r="1.6" />
              </svg>
            </button>

            <Menu.Portal>
              <div mix={Menu.popover()}>
                <div mix={Menu.list()}>
                  <button
                    type="button"
                    commandfor={drawerId}
                    command="show-modal"
                    mix={[Menu.item(), focusRingStyle]}
                  >
                    Edit role
                  </button>
                  <hr mix={Menu.separator()} />
                  <button
                    type="button"
                    commandfor={removeDrawerId}
                    command="show-modal"
                    mix={[Menu.item(), removeItemStyle, focusRingStyle]}
                  >
                    Remove member
                  </button>
                </div>
              </div>
            </Menu.Portal>
          </Menu.Context>

          <EditRoleDrawer
            id={drawerId}
            memberName={props.memberName}
            role={props.role}
            roleLabel={props.roleLabel}
            csrfToken={props.csrfToken}
            roleAction={props.roleAction}
            canAssignOwner={props.canAssignOwner}
            returnFocusTo={triggerId}
          />

          <Drawer.Context id={removeDrawerId} returnFocusTo={triggerId}>
            <Drawer.Portal>
              <div mix={Drawer.backdrop()} />
              <div mix={Drawer.content()}>
                <h1 mix={Drawer.title()}>Remove member</h1>
                <p mix={Drawer.description()}>
                  Remove {props.memberName} from this organization? They will
                  lose access immediately.
                </p>

                <form
                  method="post"
                  action={props.removeAction}
                  mix={Drawer.formStyle}
                >
                  <input
                    type="hidden"
                    name="_csrf"
                    value={props.csrfToken}
                    autoComplete="off"
                  />
                  <Drawer.Footer>
                    <button
                      type="button"
                      autofocus
                      mix={[Drawer.close({ variant: "text" }), focusRingStyle]}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      mix={button({ variant: "danger", size: "sm" })}
                    >
                      Remove member
                    </button>
                  </Drawer.Footer>
                </form>

                <Drawer.CloseIconButton />
              </div>
            </Drawer.Portal>
          </Drawer.Context>
        </>
      );
    };
  },
);
