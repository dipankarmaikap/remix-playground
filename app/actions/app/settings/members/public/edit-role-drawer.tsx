import { css, type Handle } from "remix/component";

import { Drawer } from "../../../../../ui/public/drawer.tsx";
import { Select } from "../../../../../ui/public/select.tsx";
import {
  buttonStyle,
  fieldStyle,
  focusRingStyle,
  labelStyle,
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
  let selected = handle.props.role;
  let lastRole = handle.props.role;
  let triggerId = `${handle.props.id}-role`;

  return () => {
    let props = handle.props;

    // Follow a server prop change after a save without discarding a selection
    // the user just made in this open drawer.
    if (props.role !== lastRole) {
      selected = props.role;
      lastRole = props.role;
    }

    let options = props.canAssignOwner
      ? [
          { value: "owner", label: "Owner" },
          { value: "admin", label: "Admin" },
          { value: "member", label: "Member" },
        ]
      : [
          { value: "admin", label: "Admin" },
          { value: "member", label: "Member" },
        ];
    let selectedLabel =
      options.find((option) => option.value === selected)?.label ?? selected;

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
                <span id={`${props.id}-role-label`} mix={labelStyle}>
                  Role
                </span>
                <Select.Context
                  id={`${props.id}-role-menu`}
                  triggerId={triggerId}
                >
                  <button
                    aria-labelledby={`${props.id}-role-label ${triggerId}`}
                    autofocus
                    mix={[Select.trigger(), focusRingStyle]}
                  >
                    {selectedLabel}
                  </button>
                  <Select.Portal>
                    <div mix={Select.popover()}>
                      <div mix={Select.list()}>
                        {options.map((option) => (
                          <button
                            key={option.value}
                            value={option.value}
                            aria-selected={option.value === selected}
                            mix={[
                              Select.item({
                                onSelect: (value) => {
                                  if (value === selected) return;
                                  selected = value;
                                  handle.update();
                                },
                              }),
                              focusRingStyle,
                            ]}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </Select.Portal>
                </Select.Context>
                <input type="hidden" name="role" value={selected} />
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
