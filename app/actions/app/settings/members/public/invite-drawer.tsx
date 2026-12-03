import { clientEntry, css, on, ref, type Handle } from "remix/component";

import { focusRingStyle } from "../../../../../ui/public/styles.ts";
import { media, theme } from "../../../../../ui/public/theme.ts";
import { FocusError } from "../../../../public/focus-error.tsx";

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

const triggerStyle = css({
  paddingBlock: theme.spacing["3"],
  paddingInline: theme.spacing["5"],
  font: "inherit",
  fontWeight: theme.font.weight.semibold,
  fontSize: theme.font.controlSize,
  color: theme.color.white,
  background: theme.color["blue-600"],
  border: 0,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": { filter: "brightness(1.08)" },
});

const drawerStyle = css({
  insetBlockStart: 0,
  insetBlockEnd: 0,
  insetInlineEnd: 0,
  marginBlock: 0,
  marginInlineStart: "auto",
  marginInlineEnd: 0,
  inlineSize: "min(30rem, 100vw)",
  maxInlineSize: "100vw",
  blockSize: "100vh",
  maxBlockSize: "100vh",
  "@supports (height: 100dvh)": {
    blockSize: "100dvh",
    maxBlockSize: "100dvh",
  },
  padding: 0,
  border: 0,
  borderInlineStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  background: theme.color.white,
  boxShadow: "-0.5rem 0 2rem rgb(32 36 42 / 0.18)",
  overscrollBehavior: "contain",
  // Only set display while open; a bare display rule overrides the dialog's
  // closed state and leaves an invisible panel in the layout.
  "&[open]": { display: "flex", flexDirection: "column" },
  "&::backdrop": {
    background: "rgb(32 36 42 / 0.45)",
    overflow: "hidden",
    overscrollBehavior: "contain",
  },
  [media.maxSm]: {
    inlineSize: "100vw",
    borderInlineStart: "none",
  },
});

const headerStyle = css({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: theme.spacing["3"],
  padding: theme.spacing["8"],
  paddingBlockEnd: theme.spacing["5"],
});

const titleStyle = css({
  margin: 0,
  fontSize: theme.font.size.lg,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  textWrap: "balance",
});

const introStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["2"],
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
});

const closeStyle = css({
  flex: "none",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "2rem",
  blockSize: "2rem",
  padding: 0,
  color: theme.color["gray-600"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
  [media.pointerCoarse]: {
    inlineSize: theme.control["12"],
    blockSize: theme.control["12"],
  },
});

const formStyle = css({
  flex: "1 1 auto",
  minBlockSize: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  padding: theme.spacing["8"],
  overflowY: "auto",
});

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

const footerStyle = css({
  position: "sticky",
  insetBlockEnd: 0,
  marginBlockStart: "auto",
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: theme.spacing["3"],
  padding: theme.spacing["5"],
  paddingBlockStart: theme.spacing["8"],
  background: theme.color.white,
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

const cancelStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["5"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
});

export const InviteDrawer = clientEntry(
  import.meta.url,
  function InviteDrawer(handle: Handle<InviteDrawerProps>) {
    let dialog: HTMLDialogElement | undefined;
    let { initiallyOpen } = handle.props;

    return () => {
      let props = handle.props;
      let hasErrors = Boolean(
        props.emailError || props.roleError || props.formError,
      );

      return (
        <>
          <button
            type="button"
            mix={[
              triggerStyle,
              focusRingStyle,
              on("click", () => dialog?.showModal()),
            ]}
          >
            Invite member
          </button>
          <dialog
            aria-labelledby="invite-drawer-title"
            aria-describedby="invite-drawer-intro"
            mix={[
              drawerStyle,
              ref((node, signal) => {
                if (signal.aborted) return;
                dialog = node as HTMLDialogElement;
                if (initiallyOpen && !dialog.open) dialog.showModal();
                signal.addEventListener(
                  "abort",
                  () => {
                    dialog = undefined;
                  },
                  { once: true },
                );
              }),
            ]}
          >
            <div mix={headerStyle}>
              <div>
                <h1 id="invite-drawer-title" mix={titleStyle}>
                  Invite member
                </h1>
                <p id="invite-drawer-intro" mix={introStyle}>
                  Send an invitation to join {props.organizationName}.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close invite member drawer"
                mix={[
                  closeStyle,
                  focusRingStyle,
                  on("click", () => dialog?.close()),
                ]}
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
            <form method="post" action={props.action} mix={formStyle}>
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              {props.formError ? (
                <p
                  role="alert"
                  data-form-error
                  tabIndex={-1}
                  mix={formErrorStyle}
                >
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
                  They'll receive an email with a link to create an account and
                  join the organization.
                </p>
              </div>
              {hasErrors ? <FocusError /> : null}
              <div mix={footerStyle}>
                <button
                  type="button"
                  mix={[
                    cancelStyle,
                    focusRingStyle,
                    on("click", () => dialog?.close()),
                  ]}
                >
                  Cancel
                </button>
                <button type="submit" mix={[triggerStyle, focusRingStyle]}>
                  Send invitation
                </button>
              </div>
            </form>
          </dialog>
        </>
      );
    };
  },
);
