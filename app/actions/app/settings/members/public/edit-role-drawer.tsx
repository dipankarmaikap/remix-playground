import type { Handle } from "remix/component";

import { Drawer } from "../../../../../ui/public/drawer.tsx";
import { Select } from "../../../../../ui/public/select.tsx";
import { button } from "../../../../../ui/public/button.ts";
import {
  fieldStyle,
  focusRingStyle,
  labelStyle,
} from "../../../../../ui/public/styles.ts";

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

            <form
              method="post"
              action={props.roleAction}
              mix={Drawer.formStyle}
            >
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
              <Drawer.Footer>
                <button
                  type="button"
                  mix={[Drawer.close({ variant: "text" }), focusRingStyle]}
                >
                  Cancel
                </button>
                <button type="submit" mix={button()}>
                  Save role
                </button>
              </Drawer.Footer>
            </form>

            <Drawer.CloseIconButton />
          </div>
        </Drawer.Portal>
      </Drawer.Context>
    );
  };
}
