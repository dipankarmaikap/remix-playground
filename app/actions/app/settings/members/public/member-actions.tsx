import { clientEntry, css, on, ref, type Handle } from "remix/component";

import { focusRingStyle } from "../../../../../ui/public/styles.ts";
import { media, theme } from "../../../../../ui/public/theme.ts";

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

const wrapperStyle = css({
  display: "inline-block",
});

const triggerStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "2.25rem",
  blockSize: "2.25rem",
  padding: 0,
  color: theme.color["gray-600"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.md,
  font: "inherit",
  fontSize: theme.font.size.lg,
  lineHeight: theme.font.lineHeight.tight,
  cursor: "pointer",
  "&:hover, &[aria-expanded='true']": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
  [media.pointerCoarse]: {
    inlineSize: theme.control["12"],
    blockSize: theme.control["12"],
  },
});

// The table wrapper scrolls, so an absolutely positioned menu would be
// clipped. This panel grows leftwards from the narrow actions cell instead.
const menuStyle = css({
  display: "flex",
  flexDirection: "column",
  inlineSize: "12rem",
  marginBlockStart: theme.spacing["2"],
  marginInlineStart: "calc(100% - 12rem)",
  padding: theme.spacing["0.5"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  boxShadow: "0 0.5rem 1.25rem rgb(32 36 42 / 0.12)",
  "@container (width < 600px)": {
    inlineSize: "100%",
    marginInlineStart: 0,
  },
});

const menuItemStyle = css({
  display: "flex",
  alignItems: "center",
  inlineSize: "100%",
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  textAlign: "start",
  color: theme.color["gray-900"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.sm,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
});

const removeItemStyle = css({
  color: theme.color["red-600"],
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["red-600"]} 8%, ${theme.color.white})`,
  },
});

const drawerStyle = css({
  insetBlockStart: 0,
  insetBlockEnd: 0,
  insetInlineEnd: 0,
  marginBlock: 0,
  marginInlineStart: "auto",
  marginInlineEnd: 0,
  inlineSize: "min(24rem, 100vw)",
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
  // The drawer is rendered inside the table's right-aligned actions cell.
  textAlign: "start",
  "&[open]": { display: "flex", flexDirection: "column" },
  "&::backdrop": {
    background: "rgb(32 36 42 / 0.45)",
    overflow: "hidden",
    overscrollBehavior: "contain",
  },
  [media.maxSm]: { inlineSize: "100vw", borderInlineStart: "none" },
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
  gap: theme.spacing["3"],
  padding: theme.spacing["8"],
  overflowY: "auto",
});

const labelStyle = css({
  fontWeight: theme.font.weight.semibold,
  fontSize: theme.font.size.sm,
});

const selectStyle = css({
  inlineSize: "100%",
  minBlockSize: "3rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  "&:focus-visible": { borderColor: theme.color["blue-600"] },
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

const saveStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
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

export const MemberActions = clientEntry(
  import.meta.url,
  function MemberActions(handle: Handle<MemberActionsProps>) {
    let open = false;
    let dialog: HTMLDialogElement | undefined;

    return () => {
      let props = handle.props;

      return (
        <>
          <div mix={wrapperStyle}>
            <button
              type="button"
              aria-label={`Manage ${props.memberName}`}
              aria-expanded={open}
              mix={[
                triggerStyle,
                focusRingStyle,
                on("click", () => {
                  open = !open;
                  handle.update();
                }),
              ]}
            >
              <span aria-hidden="true">···</span>
            </button>
            {open ? (
              <div mix={menuStyle}>
                <button
                  type="button"
                  mix={[
                    menuItemStyle,
                    focusRingStyle,
                    on("click", () => dialog?.showModal()),
                  ]}
                >
                  Edit role
                </button>
                <form method="post" action={props.removeAction}>
                  <input
                    type="hidden"
                    name="_csrf"
                    value={props.csrfToken}
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    mix={[menuItemStyle, removeItemStyle, focusRingStyle]}
                  >
                    Remove member
                  </button>
                </form>
              </div>
            ) : null}
          </div>
          <dialog
            aria-labelledby={`edit-role-${props.memberId}`}
            mix={[
              drawerStyle,
              ref((node, signal) => {
                if (signal.aborted) return;
                dialog = node as HTMLDialogElement;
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
                <h1 id={`edit-role-${props.memberId}`} mix={titleStyle}>
                  Edit role
                </h1>
                <p mix={introStyle}>
                  Change {props.memberName}'s role ({props.roleLabel}).
                </p>
              </div>
              <button
                type="button"
                aria-label="Close edit role drawer"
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
            <form method="post" action={props.roleAction} mix={formStyle}>
              <input
                type="hidden"
                name="_csrf"
                value={props.csrfToken}
                autoComplete="off"
              />
              <label for={`role-${props.memberId}`} mix={labelStyle}>
                Role
              </label>
              <select
                id={`role-${props.memberId}`}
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
                <button type="submit" mix={[saveStyle, focusRingStyle]}>
                  Save role
                </button>
              </div>
            </form>
          </dialog>
        </>
      );
    };
  },
);
