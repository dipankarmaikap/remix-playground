import { css, type Handle } from "remix/component";

import { Drawer } from "../../../../../ui/public/drawer.tsx";
import {
  buttonStyle,
  fieldStyle,
  focusRingStyle,
  labelStyle,
  selectStyle,
} from "../../../../../ui/public/styles.ts";
import { theme } from "../../../../../ui/public/theme.ts";

export interface EditRoleDrawerProps {
  id: string;
  memberName: string;
  role: string;
  roleLabel: string;
  csrfToken: string;
  roleAction: string;
  canAssignOwner: boolean;
  returnFocusTo?: string;
}

// Mixins here hydrate within the client entry that renders this component
// (MemberActions), since this is a plain (non-clientEntry) component.
const formStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
});

export function EditRoleDrawer(handle: Handle<EditRoleDrawerProps>) {
  return () => {
    let props = handle.props;

    return (
      <Drawer.Context id={props.id} returnFocusTo={props.returnFocusTo}>
        <Drawer.Portal>
          <div mix={Drawer.backdrop()} />
          <div mix={Drawer.content()}>
            <h1 mix={Drawer.title()}>Edit role</h1>
            <p mix={Drawer.description()}>
              Change {props.memberName}'s role ({props.roleLabel}).
            </p>

            <form method="post" action={props.roleAction} mix={formStyle}>
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              <div mix={fieldStyle}>
                <label for={`${props.id}-role`} mix={labelStyle}>
                  Role
                </label>
                <select
                  id={`${props.id}-role`}
                  name="role"
                  defaultValue={props.role}
                  autofocus
                  mix={[selectStyle, focusRingStyle]}
                >
                  {props.canAssignOwner ? (
                    <option value="owner">Owner</option>
                  ) : null}
                  <option value="admin">Admin</option>
                  <option value="member">Member</option>
                </select>
              </div>
              <div mix={Drawer.footer()}>
                <button
                  type="button"
                  mix={[Drawer.close({ variant: "text" }), focusRingStyle]}
                >
                  Cancel
                </button>
                <button type="submit" mix={[buttonStyle, focusRingStyle]}>
                  Save role
                </button>
              </div>
            </form>

            <button
              type="button"
              aria-label="Close"
              mix={[Drawer.close(), focusRingStyle]}
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </Drawer.Portal>
      </Drawer.Context>
    );
  };
}
