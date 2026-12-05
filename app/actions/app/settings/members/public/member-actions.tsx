import { clientEntry, css, on, ref, type Handle } from "remix/component";

import { Drawer } from "../../../../../ui/public/drawer.tsx";
import {
  buttonStyle,
  fieldStyle,
  focusRingStyle,
  labelStyle,
  selectStyle,
  smallButtonStyle,
} from "../../../../../ui/public/styles.ts";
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

// A popover lives in the top layer, so it is not clipped by the scrolling
// table wrapper. Anchor positioning keeps it tethered to the row trigger and
// flips it when the viewport edge is reached.
const menuStyle = css({
  inlineSize: "12rem",
  maxInlineSize: "calc(100vw - 1rem)",
  margin: 0,
  padding: theme.spacing["0.5"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  boxShadow: "0 0.5rem 1.25rem rgb(32 36 42 / 0.12)",
  overflow: "visible",
  "@supports (position-area: block-end)": {
    positionArea: "block-end span-inline-start",
    positionTryFallbacks: "flip-block, flip-inline, flip-block flip-inline",
    inset: "auto",
  },
  // Without anchor positioning the UA centers a popover in the viewport. The
  // toggle handler positions it from script instead.
  "@supports not (position-area: block-end)": {
    position: "fixed",
    inset: "auto",
  },
  "@supports not selector(:popover-open)": {
    display: "none",
  },
});

const menuPanelStyle = css({
  display: "flex",
  flexDirection: "column",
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

function supportsAnchorPositioning() {
  return typeof CSS !== "undefined" && CSS.supports("position-area: block-end");
}

// Native focusgroup handles Up/Down/Home/End. Older browsers get that
// movement from this fallback. The menu/item roles stay in the markup because
// Chromium does not expose focusgroup-inferred roles to the a11y tree yet.
function setupMenuGroup(group: HTMLElement, signal: AbortSignal) {
  if ("focusGroup" in HTMLElement.prototype) return;

  let items = () =>
    Array.from(
      group.querySelectorAll<HTMLButtonElement>("button:not([disabled])"),
    );

  group.addEventListener(
    "keydown",
    (event) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;

      let all = items();
      let current = all.indexOf(document.activeElement as HTMLButtonElement);
      if (current < 0) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      let next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? all.length - 1
            : (current + (event.key === "ArrowUp" ? -1 : 1) + all.length) %
              all.length;
      all[next]?.focus({ preventScroll: true });
    },
    { signal },
  );
}

// Hovering an item should also focus it, so arrow keys continue from the item
// under the pointer. Only mouse input does this; touch scrolling also fires
// pointermove.
function focusItemUnderPointer(event: PointerEvent) {
  if (event.pointerType !== "mouse") return;
  let item = (event.target as HTMLElement | null)?.closest("button");
  if (item && document.activeElement !== item) {
    item.focus({ preventScroll: true });
  }
}

export const MemberActions = clientEntry(
  import.meta.url,
  function MemberActions(handle: Handle<MemberActionsProps>) {
    let triggerNode: HTMLButtonElement | undefined;
    let menuNode: HTMLDivElement | undefined;
    let open = false;
    let enterOnOpen = false;

    function firstMenuItem() {
      return menuNode?.querySelector<HTMLButtonElement>("button");
    }

    function positionMenu() {
      if (!triggerNode || !menuNode || supportsAnchorPositioning()) return;

      let triggerRect = triggerNode.getBoundingClientRect();
      let menuRect = menuNode.getBoundingClientRect();
      let margin = 8;
      let left = Math.min(
        Math.max(margin, triggerRect.right - menuRect.width),
        window.innerWidth - menuRect.width - margin,
      );
      let top = triggerRect.bottom + margin;
      if (top + menuRect.height > window.innerHeight - margin) {
        top = Math.max(margin, triggerRect.top - menuRect.height - margin);
      }
      menuNode.style.left = `${left}px`;
      menuNode.style.top = `${top}px`;
    }

    return () => {
      let props = handle.props;
      let triggerId = `${props.memberId}-actions-button`;
      let menuId = `${props.memberId}-actions-menu`;
      let drawerId = `${props.memberId}-role-drawer`;

      return (
        <>
          <div mix={wrapperStyle}>
            <button
              id={triggerId}
              type="button"
              aria-label={`Manage ${props.memberName}`}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={menuId}
              commandfor={menuId}
              command="toggle-popover"
              mix={[
                triggerStyle,
                focusRingStyle,
                ref((node) => {
                  triggerNode = node as HTMLButtonElement;
                }),
                on("pointerdown", () => {
                  enterOnOpen = false;
                }),
                on("keydown", (event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    if (menuNode?.matches(":popover-open")) {
                      firstMenuItem()?.focus();
                    } else {
                      enterOnOpen = true;
                      triggerNode?.click();
                    }
                    return;
                  }
                  if (event.key === "Enter" || event.key === " ") {
                    enterOnOpen = true;
                  }
                }),
              ]}
            >
              <span aria-hidden="true">···</span>
            </button>
            <div
              id={menuId}
              popover="auto"
              mix={[
                menuStyle,
                ref((node, signal) => {
                  menuNode = node as HTMLDivElement;
                  if (!supportsAnchorPositioning()) {
                    window.addEventListener("resize", positionMenu, { signal });
                  }
                  signal.addEventListener(
                    "abort",
                    () => {
                      menuNode = undefined;
                    },
                    { once: true },
                  );
                }),
                on("toggle", (event) => {
                  open = event.newState === "open";
                  if (!open) {
                    triggerNode?.setAttribute("aria-expanded", "false");
                    enterOnOpen = false;
                    return;
                  }

                  triggerNode?.setAttribute("aria-expanded", "true");
                  positionMenu();
                  if (enterOnOpen) {
                    enterOnOpen = false;
                    firstMenuItem()?.focus();
                  }
                }),
              ]}
            >
              <div
                {...({ focusgroup: "menu nomemory" } as any)}
                // Native focusgroup is supposed to infer `menu`/`menuitem`, but
                // the Chromium build the e2e suite drives does not expose those
                // inferred roles to the accessibility tree. Keep them explicit.
                role="menu"
                aria-labelledby={triggerId}
                mix={[
                  menuPanelStyle,
                  ref((node, signal) => {
                    setupMenuGroup(node as HTMLElement, signal);
                    node.addEventListener(
                      "pointermove",
                      focusItemUnderPointer,
                      {
                        signal,
                      },
                    );
                  }),
                  on("focusout", (event) => {
                    let next = event.relatedTarget as Node | null;
                    if (!next || next === triggerNode) return;
                    if (!menuNode?.contains(next)) menuNode?.hidePopover();
                  }),
                ]}
              >
                <button
                  type="button"
                  role="menuitem"
                  commandfor={drawerId}
                  command="show-modal"
                  mix={[
                    menuItemStyle,
                    focusRingStyle,
                    on("click", () => menuNode?.hidePopover()),
                  ]}
                >
                  Edit role
                </button>
                <form method="post" action={props.removeAction} role="none">
                  <input
                    type="hidden"
                    name="_csrf"
                    value={props.csrfToken}
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    role="menuitem"
                    mix={[menuItemStyle, removeItemStyle, focusRingStyle]}
                  >
                    Remove member
                  </button>
                </form>
              </div>
            </div>
          </div>
          <Drawer
            id={drawerId}
            title="Edit role"
            description={`Change ${props.memberName}'s role (${props.roleLabel}).`}
            formAction={props.roleAction}
            csrfToken={props.csrfToken}
            returnFocusTo={triggerId}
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
                  Save role
                </button>
              </>
            }
          >
            <div mix={fieldStyle}>
              <label for={`${drawerId}-role`} mix={labelStyle}>
                Role
              </label>
              <select
                id={`${drawerId}-role`}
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
          </Drawer>
        </>
      );
    };
  },
);
