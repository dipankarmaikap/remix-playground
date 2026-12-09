import {
  attrs,
  createMixin,
  css,
  on,
  type Handle,
  type RemixNode,
} from "remix/component";

import { createId } from "./id.ts";
import { controlBgHover, focusRingStyle } from "./styles.ts";
import { media, theme } from "./theme.ts";

// Parts are mixins, so the feature component that renders them must be the
// clientEntry boundary (see InviteDrawer/MemberActions). This keeps behavior
// out of serialized client-entry props, where only css() mixins survive.

interface DrawerContextProps {
  id?: string;
  direction?: "left" | "right";
  initiallyOpen?: boolean;
  returnFocusTo?: string;
  children?: RemixNode;
}

interface DrawerContextValue {
  readonly id: string;
  readonly titleId: string;
  readonly descriptionId: string;
  readonly direction: "left" | "right";
  readonly initiallyOpen: boolean;
  readonly returnFocusTo?: string;
  dialog?: HTMLDialogElement;
  open(): void;
  close(): void;
  registerSurface(node: HTMLDialogElement): void;
  unregisterSurface(node: HTMLDialogElement): void;
}

/**
 * Provider owns a stable model object. Getters read current props so trigger,
 * portal, and mixins stay in sync without the provider re-rendering.
 */
function Context(handle: Handle<DrawerContextProps, DrawerContextValue>) {
  let fallbackId = createId("drawer");

  let model: DrawerContextValue = {
    get id() {
      return handle.props.id ?? fallbackId;
    },
    get titleId() {
      return `${this.id}-title`;
    },
    get descriptionId() {
      return `${this.id}-description`;
    },
    get direction() {
      return handle.props.direction ?? "right";
    },
    get initiallyOpen() {
      return handle.props.initiallyOpen ?? false;
    },
    get returnFocusTo() {
      return handle.props.returnFocusTo;
    },
    dialog: undefined,
    open() {
      this.dialog?.showModal();
    },
    close() {
      this.dialog?.close();
    },
    registerSurface(node) {
      this.dialog = node;
    },
    unregisterSurface(node) {
      if (this.dialog === node) this.dialog = undefined;
    },
  };

  handle.context.set(model);

  return () => handle.props.children;
}

function getContext(handle: {
  context: { get: Handle["context"]["get"] };
}): DrawerContextValue {
  let context = handle.context.get(Context);
  if (context == null) {
    throw new Error(
      "Drawer components must be rendered inside <Drawer.Context>.",
    );
  }
  return context;
}

function requireContext(handle: {
  context: { get: Handle["context"]["get"] };
}): DrawerContextValue {
  return getContext(handle);
}

function focusFirstError(node: HTMLDialogElement) {
  if (!node.open) return;
  let target = node.querySelector<HTMLElement>(
    '[aria-invalid="true"], [data-form-error]',
  );
  if (target && node.ownerDocument.activeElement !== target) {
    target.focus();
  }
}

/**
 * Browser-only dialog behavior: register the surface, auto-open when requested,
 * focus the first invalid control, and restore focus to an explicit target when
 * native return focus would land on a now-hidden invoker (e.g. a menu item).
 */
const surface = createMixin<HTMLDialogElement>(
  (handle) => {
    let context = getContext(handle);
    let registeredNode: HTMLDialogElement | undefined;

    handle.addEventListener("insert", (event) => {
      let node = event.node;
      registeredNode = node;
      context.registerSurface(node);

      node.addEventListener(
        "close",
        () => {
          let targetId = context.returnFocusTo;
          if (!targetId) return;
          // Native focus return targets the invoker, which may now be hidden.
          // Move focus after the dialog's close handling settles.
          node.ownerDocument.defaultView?.requestAnimationFrame(() => {
            node.ownerDocument.getElementById(targetId)?.focus();
          });
        },
        { signal: handle.signal },
      );

      if (context.initiallyOpen && !node.open) {
        node.showModal();
      }
      focusFirstError(node);
    });

    // Re-run on commits so a frame update that re-renders form errors while the
    // drawer is mounted still opens (when requested) and moves focus to the
    // invalid control. showModal() is a no-op guard via node.open.
    handle.addEventListener("commit", (event) => {
      let node = event.node;
      if (context.initiallyOpen && !node.open) {
        node.showModal();
      }
      focusFirstError(node);
    });

    handle.addEventListener("remove", () => {
      if (registeredNode) context.unregisterSurface(registeredNode);
    });
  },
  { ssr: false },
);

// The native <dialog> is the top layer and modal focus trap; this shell is a
// full-viewport transparent container so the backdrop/content can be separate
// positioned layers inside it.
const surfaceStyle = css({
  position: "fixed",
  inset: 0,
  inlineSize: "100vw",
  blockSize: "100dvh",
  maxInlineSize: "none",
  maxBlockSize: "none",
  margin: 0,
  padding: 0,
  border: 0,
  background: "transparent",
  overflow: "hidden",
  textAlign: "start",
  // Only set display while open; a bare display rule overrides the dialog's
  // closed state and leaves an invisible panel in the layout.
  "&:modal": { display: "block", overscrollBehavior: "contain" },
  "&::backdrop": {
    background: "rgb(32 36 42 / 0.32)",
    overflow: "hidden",
    overscrollBehavior: "contain",
  },
});

function Portal(handle: Handle<{ children?: RemixNode }>) {
  return () => {
    let context = requireContext(handle);
    // showModal() dialogs dismiss on close requests (Esc) by default, so no
    // closedby attribute is needed here.
    return (
      <dialog
        id={context.id}
        data-drawer-dialog=""
        data-direction={context.direction}
        aria-labelledby={context.titleId}
        aria-describedby={context.descriptionId}
        mix={[surfaceStyle, surface()]}
      >
        {handle.props.children}
      </dialog>
    );
  };
}

const trigger = createMixin<HTMLButtonElement>((handle) => {
  let context = getContext(handle);

  return (props) => [
    attrs({
      type: props.type ?? "button",
      commandfor: context.id,
      command: "show-modal",
      "aria-haspopup": "dialog",
      "aria-controls": context.id,
    }),
  ];
});

// Real click target behind the panel. The visible scrim lives on ::backdrop so
// it stays aligned with the native top-layer surface; this layer only captures
// outside clicks.
const backdropStyle = css({
  position: "fixed",
  inset: 0,
  background: "transparent",
  zIndex: 0,
});

const backdrop = createMixin<HTMLElement>((handle) => {
  let context = getContext(handle);

  return () => [
    attrs({ "data-drawer-backdrop": "", "aria-hidden": "true" }),
    backdropStyle,
    on("click", () => {
      context.close();
    }),
  ];
});

const contentStyle = css({
  // A drawer can be rendered inside a cell that aligns its text (the members
  // table's actions column). Reset it here so the panel reads consistently.
  textAlign: "start",
  position: "absolute",
  insetBlock: 0,
  insetInlineEnd: 0,
  inlineSize: "min(28rem, 100vw)",
  maxInlineSize: "100vw",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  padding: theme.spacing["8"],
  overflowY: "auto",
  overscrollBehavior: "contain",
  background: theme.color.white,
  borderInlineStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  boxShadow: "-0.5rem 0 2rem rgb(32 36 42 / 0.18)",
  zIndex: 1,
  '&[data-direction="left"]': {
    insetInlineStart: 0,
    insetInlineEnd: "auto",
    borderInlineStart: 0,
    borderInlineEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
    boxShadow: "0.5rem 0 2rem rgb(32 36 42 / 0.18)",
  },
  [media.maxSm]: {
    inlineSize: "100vw",
    borderInlineStart: "none",
    borderInlineEnd: "none",
  },
});

const content = createMixin<HTMLElement>((handle) => {
  let context = getContext(handle);

  return () => [
    attrs({
      "data-drawer-content": "",
      "data-direction": context.direction,
    }),
    contentStyle,
  ];
});

const titleStyle = css({
  margin: 0,
  paddingInlineEnd: theme.spacing["12"],
  fontSize: theme.font.size.lg,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  textWrap: "balance",
});

const title = createMixin<HTMLElement>((handle) => {
  let context = getContext(handle);

  return () => [
    attrs({ id: context.titleId, "data-drawer-title": "" }),
    titleStyle,
  ];
});

const descriptionStyle = css({
  margin: 0,
  marginBlockStart: theme.spacing["2"],
  color: theme.color["gray-600"],
  fontSize: theme.font.size.sm,
});

const description = createMixin<HTMLElement>((handle) => {
  let context = getContext(handle);

  return () => [
    attrs({ id: context.descriptionId, "data-drawer-description": "" }),
    descriptionStyle,
  ];
});

const footerStyle = css({
  position: "sticky",
  insetBlockEnd: `calc(-1 * ${theme.spacing["8"]})`,
  // Pin to the panel bottom when the form is short (the form itself grows
  // via drawerFormStyle's flex); sticky above keeps it visible on scroll
  // when the form overflows.
  marginBlockStart: "auto",
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: theme.spacing["3"],
  marginInline: `calc(-1 * ${theme.spacing["8"]})`,
  marginBlockEnd: `calc(-1 * ${theme.spacing["8"]})`,
  paddingBlock: theme.spacing["5"],
  paddingBlockStart: theme.spacing["6"],
  // Inline padding matches the panel padding so the footer actions line up
  // with the form fields above them instead of sitting inset from them.
  paddingInline: theme.spacing["8"],
  background: theme.color.white,
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

const footer = createMixin<HTMLElement>((handle) => {
  getContext(handle);
  return () => [attrs({ "data-drawer-footer": "" }), footerStyle];
});

const iconCloseStyle = css({
  position: "absolute",
  insetBlockStart: theme.spacing["8"],
  insetInlineEnd: theme.spacing["8"],
  zIndex: 1,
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
    background: controlBgHover,
  },
  [media.pointerCoarse]: {
    inlineSize: theme.control["12"],
    blockSize: theme.control["12"],
  },
});

// Borderless text action (the drawer's Cancel): quiet next to the primary
// button, underlined on hover. The padding and min size keep a comfortable
// pointer target even though nothing is drawn around the label.
const textCloseStyle = css({
  minBlockSize: theme.control["12"],
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: "transparent",
  border: 0,
  borderRadius: theme.radius.sm,
  cursor: "pointer",
  "&:hover": {
    color: theme.color["gray-600"],
    textDecoration: "underline",
    textUnderlineOffset: theme.font.underlineOffset,
  },
});

interface CloseOptions {
  variant?: "icon" | "text";
}

const closeMixin = createMixin<HTMLButtonElement, [options: CloseOptions]>(
  (handle) => {
    let context = getContext(handle);

    return (options, props) => {
      let variant = options.variant ?? "icon";
      return [
        attrs({
          type: props.type ?? "button",
          commandfor: context.id,
          command: "close",
          ...(variant === "icon" && props["aria-label"] == null
            ? { "aria-label": "Close" }
            : null),
        }),
        variant === "icon" ? iconCloseStyle : textCloseStyle,
        focusRingStyle,
      ];
    };
  },
);

// Always pass an options argument so the mixin render receives
// `(options, currentProps)`; calling a mixin factory with no arguments would
// shift the current props into the options slot.
function close(options: CloseOptions = {}) {
  return closeMixin(options);
}

export const drawerFormStyle = css({
  display: "flex",
  flexDirection: "column",
  // Grow to fill the panel so the footer can pin to its bottom via
  // marginBlockStart: auto; basis auto keeps overflowing forms sized by
  // their content so the panel scrolls instead of crushing the fields.
  flex: "1 1 auto",
  gap: theme.spacing["6"],
});

export function DrawerFooter(handle: Handle<{ children?: RemixNode }>) {
  return () => <div mix={footer()}>{handle.props.children}</div>;
}

export function DrawerCloseIconButton() {
  return () => (
    <button type="button" aria-label="Close" mix={close()}>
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
  );
}

export const Drawer = {
  Context,
  Portal,
  trigger,
  backdrop,
  content,
  title,
  description,
  footer,
  close,
  Footer: DrawerFooter,
  CloseIconButton: DrawerCloseIconButton,
  formStyle: drawerFormStyle,
};
