import { clientEntry, css, type Handle } from "remix/component";

import { Drawer } from "../../../../../ui/public/drawer.tsx";
import { Select } from "../../../../../ui/public/select.tsx";
import {
  buttonStyle,
  fieldErrorStyle,
  fieldStyle,
  focusRingStyle,
  inputStyle,
  labelStyle,
} from "../../../../../ui/public/styles.ts";
import { theme } from "../../../../../ui/public/theme.ts";
import { FormError } from "../../../../../ui/public/form-error.tsx";

export interface InviteDrawerProps {
  action: string;
  csrfToken: string;
  organizationName: string;
  emailValue?: string;
  roleValue?: string;
  emailError?: string;
  roleError?: string;
  formError?: string;
  initiallyOpen: boolean;
}

const drawerId = "invite-member-drawer";

const formStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
});

const controlWrapStyle = css({
  position: "relative",
  display: "block",
  "& > svg": {
    position: "absolute",
    insetInlineStart: theme.spacing["3"],
    insetBlockStart: "50%",
    translate: "0 -50%",
    color: theme.color["gray-600"],
    pointerEvents: "none",
  },
  "& > input": {
    paddingInlineStart: "2.75rem",
  },
});

const infoStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: theme.spacing["3"],
  padding: theme.spacing["3"],
  borderRadius: theme.radius.md,
  background: `color-mix(in oklab, ${theme.color["blue-600"]} 8%, ${theme.color.white})`,
  "& > svg": { flex: "none", color: theme.color["blue-600"] },
});

const infoTextStyle = css({
  margin: 0,
  fontSize: theme.font.size.sm,
  color: theme.color["gray-900"],
});

export const InviteDrawer = clientEntry(
  import.meta.url,
  function InviteDrawer(handle: Handle<InviteDrawerProps>) {
    let role = handle.props.roleValue ?? "member";
    let lastRoleValue = handle.props.roleValue;

    return () => {
      let props = handle.props;
      let hasErrors = Boolean(
        props.emailError || props.roleError || props.formError,
      );

      // Keep the local choice while the user is editing, but adopt the
      // server's value when a validation response re-renders the drawer.
      if (props.roleValue !== lastRoleValue) {
        role = props.roleValue ?? "member";
        lastRoleValue = props.roleValue;
      }

      return (
        <Drawer.Context id={drawerId} initiallyOpen={props.initiallyOpen}>
          <button
            type="button"
            mix={[Drawer.trigger(), buttonStyle, focusRingStyle]}
          >
            Invite member
          </button>

          <Drawer.Portal>
            <div mix={Drawer.backdrop()} />
            <div mix={Drawer.content()}>
              <h1 mix={Drawer.title()}>Invite member</h1>
              <p mix={Drawer.description()}>
                Send an invitation to join {props.organizationName}.
              </p>

              <form method="post" action={props.action} mix={formStyle}>
                <input
                  type="hidden"
                  name="_csrf"
                  value={props.csrfToken}
                  autoComplete="off"
                />
                {props.formError ? (
                  <FormError formError={props.formError} />
                ) : null}
                <div mix={fieldStyle}>
                  <label for="invite-email" mix={labelStyle}>
                    Email <span aria-hidden="true">*</span>
                  </label>
                  <span mix={controlWrapStyle}>
                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                    <input
                      id="invite-email"
                      name="email"
                      type="email"
                      placeholder="name@example.com"
                      autoComplete="email"
                      spellCheck={false}
                      autoCorrect="off"
                      autoCapitalize="none"
                      enterKeyHint="next"
                      maxLength={254}
                      required
                      autofocus={hasErrors ? undefined : true}
                      defaultValue={props.emailValue}
                      aria-invalid={props.emailError ? true : undefined}
                      aria-describedby={
                        props.emailError ? "invite-email-error" : undefined
                      }
                      mix={[inputStyle, focusRingStyle]}
                    />
                  </span>
                  {props.emailError ? (
                    <p id="invite-email-error" mix={fieldErrorStyle}>
                      {props.emailError}
                    </p>
                  ) : null}
                </div>
                <div mix={fieldStyle}>
                  <span id="invite-role-label" mix={labelStyle}>
                    Role
                  </span>
                  <Select.Context id="invite-role-menu" triggerId="invite-role">
                    <button
                      aria-labelledby="invite-role-label invite-role"
                      aria-invalid={props.roleError ? true : undefined}
                      aria-describedby={
                        props.roleError ? "invite-role-error" : undefined
                      }
                      mix={[Select.trigger(), focusRingStyle]}
                    >
                      {role === "admin" ? "Admin" : "Member"}
                    </button>
                    <Select.Portal>
                      <div mix={Select.popover()}>
                        <div mix={Select.list()}>
                          <button
                            value="admin"
                            aria-selected={role === "admin"}
                            mix={[
                              Select.item({
                                onSelect: (value) => {
                                  if (value === role) return;
                                  role = value;
                                  handle.update();
                                },
                              }),
                              focusRingStyle,
                            ]}
                          >
                            Admin
                          </button>
                          <button
                            value="member"
                            aria-selected={role === "member"}
                            mix={[
                              Select.item({
                                onSelect: (value) => {
                                  if (value === role) return;
                                  role = value;
                                  handle.update();
                                },
                              }),
                              focusRingStyle,
                            ]}
                          >
                            Member
                          </button>
                        </div>
                      </div>
                    </Select.Portal>
                  </Select.Context>
                  <input type="hidden" name="role" value={role} />
                  {props.roleError ? (
                    <p id="invite-role-error" mix={fieldErrorStyle}>
                      {props.roleError}
                    </p>
                  ) : null}
                </div>
                <div mix={infoStyle}>
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 11v6M12 7h.01" strokeLinecap="round" />
                  </svg>
                  <p mix={infoTextStyle}>
                    They'll receive an email with a link to create an account
                    and join the organization.
                  </p>
                </div>
                <div mix={Drawer.footer()}>
                  <button
                    type="button"
                    mix={[Drawer.close({ variant: "text" }), focusRingStyle]}
                  >
                    Cancel
                  </button>
                  <button type="submit" mix={[buttonStyle, focusRingStyle]}>
                    Send invitation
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
  },
);
