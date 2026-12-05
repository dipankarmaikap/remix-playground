import {
  clientEntry,
  css,
  on,
  ref,
  type Handle,
  type RemixNode,
} from "remix/component";

import { focusRingStyle } from "./styles.ts";
import { media, theme } from "./theme.ts";

export interface DrawerProps {
  /** Unique DOM id. Trigger buttons open the drawer with `commandfor={id}`. */
  id: string;
  title: string;
  description?: string;
  /** Open once hydrated, e.g. to reveal validation errors from a failed POST. */
  initiallyOpen?: boolean;
  /**
   * When set, the content and footer are wrapped in a POST form that carries
   * the CSRF token. Leave it out for a non-form drawer.
   */
  formAction?: string;
  csrfToken?: string;
  children: RemixNode;
  footer?: RemixNode;
  /** Element to focus after the drawer closes instead of the hidden invoker. */
  returnFocusTo?: string;
}

const drawerStyle = css({
  position: "fixed",
  insetBlock: 0,
  insetInlineEnd: 0,
  marginBlock: 0,
  marginInlineStart: "auto",
  marginInlineEnd: 0,
  inlineSize: "min(28rem, 100vw)",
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
  // A drawer can be rendered inside a cell that aligns its text (the members
  // table's actions column). Reset it here so the panel reads consistently.
  textAlign: "start",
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
});

const bodyStyle = css({
  flex: "1 1 auto",
  minBlockSize: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  padding: theme.spacing["8"],
  overflowY: "auto",
  overscrollBehavior: "contain",
});

const footerStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: theme.spacing["3"],
  padding: theme.spacing["5"],
  paddingBlockStart: theme.spacing["8"],
  background: theme.color.white,
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

export const Drawer = clientEntry(
  import.meta.url,
  function Drawer(handle: Handle<DrawerProps>) {
    let dialog: HTMLDialogElement | undefined;

    // A rejected POST updates the form in place, so the error state can arrive
    // without a remount. Focus the invalid control after that commit; the
    // browser otherwise resets focus to the document body once the old submit
    // button is replaced.
    function focusFirstError() {
      if (!dialog?.open) return;
      let target = dialog.querySelector<HTMLElement>(
        '[aria-invalid="true"], [data-form-error]',
      );
      if (target && document.activeElement !== target) target.focus();
    }

    return () => {
      let props = handle.props;
      let titleId = `${props.id}-title`;
      let descriptionId = props.description
        ? `${props.id}-description`
        : undefined;
      let content = (
        <>
          <div mix={bodyStyle}>{props.children}</div>
          {props.footer ? <div mix={footerStyle}>{props.footer}</div> : null}
        </>
      );

      if (props.initiallyOpen) {
        handle.queueTask(focusFirstError);
      }

      return (
        <dialog
          id={props.id}
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          mix={[
            drawerStyle,
            ref((node, signal) => {
              if (signal.aborted) return;
              dialog = node as HTMLDialogElement;
              if (props.initiallyOpen && !dialog.open) dialog.showModal();

              node.addEventListener(
                "close",
                () => {
                  let targetId = props.returnFocusTo;
                  if (!targetId) return;
                  // Native focus return targets the invoker, which may now be
                  // hidden (for example a closed row menu). Move it explicitly.
                  requestAnimationFrame(() => {
                    document.getElementById(targetId)?.focus();
                  });
                },
                { signal },
              );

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
              <h1 id={titleId} mix={titleStyle}>
                {props.title}
              </h1>
              {props.description ? (
                <p id={descriptionId} mix={introStyle}>
                  {props.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label={`Close ${props.title}`}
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
          {props.formAction ? (
            <form method="post" action={props.formAction} mix={formStyle}>
              {props.csrfToken ? (
                <input
                  type="hidden"
                  name="_csrf"
                  value={props.csrfToken}
                  autoComplete="off"
                />
              ) : null}
              {content}
            </form>
          ) : (
            content
          )}
        </dialog>
      );
    };
  },
);
