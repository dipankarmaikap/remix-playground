import { css, type Handle } from "remix/component";

import { Drawer } from "../../../../ui/public/drawer.tsx";
import {
  buttonStyle,
  focusRingStyle,
  smallButtonStyle,
} from "../../../../ui/public/styles.ts";
import { theme } from "../../../../ui/public/theme.ts";
import { FocusError } from "../../../public/focus-error.tsx";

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

const fieldStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
});

const labelStyle = css({
  fontWeight: theme.font.weight.semibold,
  fontSize: theme.font.size.sm,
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
});

const controlStyle = css({
  inlineSize: "100%",
  minBlockSize: "3rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  paddingInlineStart: "2.75rem",
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  "&::placeholder": { color: theme.color["gray-600"] },
  "&:focus-visible": { borderColor: theme.color["blue-600"] },
  '&[aria-invalid="true"]': { borderColor: theme.color["red-600"] },
});

const selectStyle = css({
  inlineSize: "100%",
  minBlockSize: "3rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  paddingInlineStart: "2.75rem",
  paddingInlineEnd: "2rem",
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  "&:focus-visible": { borderColor: theme.color["blue-600"] },
  '&[aria-invalid="true"]': { borderColor: theme.color["red-600"] },
});

const fieldErrorStyle = css({
  margin: 0,
  color: theme.color["red-600"],
  fontSize: theme.font.size.xs,
});

const formErrorStyle = css({
  margin: 0,
  padding: theme.spacing["3"],
  color: theme.color["red-600"],
  border: `${theme.border.width} solid currentColor`,
  borderRadius: theme.radius.md,
  background: theme.color.white,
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

export function InviteDrawer(handle: Handle<InviteDrawerProps>) {
  return () => {
    let props = handle.props;
    let hasErrors = Boolean(
      props.emailError || props.roleError || props.formError,
    );

    return (
      <>
        <button
          type="button"
          commandfor={drawerId}
          command="show-modal"
          aria-haspopup="dialog"
          mix={[buttonStyle, focusRingStyle]}
        >
          Invite member
        </button>
        <Drawer
          id={drawerId}
          title="Invite member"
          description={`Send an invitation to join ${props.organizationName}.`}
          initiallyOpen={props.initiallyOpen}
          formAction={props.action}
          csrfToken={props.csrfToken}
          footer={
            <>
              <button
                type="button"
                commandfor={drawerId}
                command="close"
                mix={[smallButtonStyle, focusRingStyle]}
              >
                Cancel
              </button>
              <button type="submit" mix={[buttonStyle, focusRingStyle]}>
                Send invitation
              </button>
            </>
          }
        >
          {props.formError ? (
            <p role="alert" data-form-error tabIndex={-1} mix={formErrorStyle}>
              {props.formError}
            </p>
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
                mix={[controlStyle, focusRingStyle]}
              />
            </span>
            {props.emailError ? (
              <p id="invite-email-error" mix={fieldErrorStyle}>
                {props.emailError}
              </p>
            ) : null}
          </div>
          <div mix={fieldStyle}>
            <label for="invite-role" mix={labelStyle}>
              Role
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
                strokeLinecap="round"
              >
                <circle cx="9" cy="8" r="3" />
                <path d="M3 20a6 6 0 0 1 12 0M17 11a3 3 0 1 0-2-5M17 14a5 5 0 0 1 4 5" />
              </svg>
              <select
                id="invite-role"
                name="role"
                defaultValue={props.roleValue ?? "member"}
                aria-invalid={props.roleError ? true : undefined}
                aria-describedby={
                  props.roleError ? "invite-role-error" : undefined
                }
                mix={[selectStyle, focusRingStyle]}
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
              </select>
            </span>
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
              They'll receive an email with a link to create an account and join
              the organization.
            </p>
          </div>
          {hasErrors ? <FocusError /> : null}
        </Drawer>
      </>
    );
  };
}
