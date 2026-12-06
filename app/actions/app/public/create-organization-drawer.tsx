import { css, on, type Handle } from "remix/component";

import { Drawer } from "../../../ui/public/drawer.tsx";
import {
  buttonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
} from "../../../ui/public/styles.ts";
import { theme } from "../../../ui/public/theme.ts";

// Shared by the sidebar trigger and the dialog so the invoker command targets
// the right element.
export const createOrganizationDrawerId = "create-organization-drawer";

/** Server-provided state for re-opening the drawer with validation feedback. */
export interface CreateOrganizationDrawerState {
  name?: string;
  nameError?: string;
}

export interface CreateOrganizationDrawerProps {
  action: string;
  csrfToken: string;
  initiallyOpen: boolean;
  returnFocusTo?: string;
  name?: string;
  nameError?: string;
}

// Plain component hydrated inside OrganizationSwitcher, so the dialog markup is
// server-rendered and the drawer mixins stay in that client-entry boundary.
const formStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
});

export function CreateOrganizationDrawer(
  handle: Handle<CreateOrganizationDrawerProps>,
) {
  return () => {
    let props = handle.props;

    return (
      <Drawer.Context
        id={createOrganizationDrawerId}
        initiallyOpen={props.initiallyOpen}
        returnFocusTo={props.returnFocusTo}
      >
        <Drawer.Portal>
          <div mix={Drawer.backdrop()} />
          <div mix={Drawer.content()}>
            <h1 mix={Drawer.title()}>New organization</h1>
            <p mix={Drawer.description()}>
              You'll be the owner. Members can be invited afterwards.
            </p>

            <form
              method="post"
              action={props.action}
              mix={[
                formStyle,
                // The signed-in shell survives client-side navigation, so the
                // dialog would otherwise stay open after a successful create.
                // Closing on submit is safe: a validation response re-renders
                // with initiallyOpen and the surface reopens the dialog.
                on("submit", (event) => {
                  event.currentTarget.closest("dialog")?.close();
                }),
              ]}
            >
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              <div mix={fieldStyle}>
                <label for="organization-name" mix={labelStyle}>
                  Name <span aria-hidden="true">*</span>
                </label>
                <input
                  id="organization-name"
                  name="name"
                  type="text"
                  autoComplete="organization"
                  required
                  maxLength={80}
                  defaultValue={props.name}
                  aria-invalid={props.nameError ? true : undefined}
                  aria-describedby={
                    props.nameError ? "organization-name-error" : undefined
                  }
                  autofocus={props.nameError ? undefined : true}
                  mix={[inputStyle, focusRingStyle]}
                />
                {props.nameError ? (
                  <p id="organization-name-error" mix={fieldErrorStyle}>
                    {props.nameError}
                  </p>
                ) : null}
              </div>
              <div mix={Drawer.footer()}>
                <button
                  type="button"
                  mix={[Drawer.close({ variant: "text" }), focusRingStyle]}
                >
                  Cancel
                </button>
                <button type="submit" mix={[buttonStyle, focusRingStyle]}>
                  Create organization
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
