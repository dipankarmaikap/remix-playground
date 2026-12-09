import {
  createMixin,
  css,
  on,
  attrs,
  type Handle,
  type RemixNode,
} from "remix/component";

import { createId } from "./id.ts";
import { controlBgHover } from "./styles.ts";
import { theme } from "./theme.ts";

// Parts are mixins, so the feature component that renders them must be the
// clientEntry boundary (see MemberActions). This keeps behavior out of
// serialized client-entry props, where only css() mixins survive.

export interface MenuContextProps {
  id?: string;
  triggerId?: string;
  children?: RemixNode;
}

export interface MenuContextValue {
  readonly id: string;
  readonly triggerId: string;
  trigger?: HTMLButtonElement;
  popover?: HTMLElement;
  open: boolean;
  enterOnOpen: boolean;
  readonly items: Set<HTMLElement>;
  registerTrigger(node: HTMLButtonElement): void;
  unregisterTrigger(node: HTMLButtonElement): void;
  registerPopover(node: HTMLElement): void;
  unregisterPopover(node: HTMLElement): void;
  registerItem(node: HTMLElement): void;
  unregisterItem(node: HTMLElement): void;
  setOpen(open: boolean): void;
  close(): void;
  firstItem(): HTMLElement | undefined;
  orderedItems(): HTMLElement[];
}

// Hairline panel border (gray-200, like the drawer/table surfaces) plus the
// shadow for elevation, and CSS anchor positioning. The primitive never
// measures or positions from script; browsers without anchor positioning
// fall back to a fixed corner placement.
const popoverStyle = css({
  inlineSize: "12rem",
  maxInlineSize: "calc(100vw - 1rem)",
  margin: 0,
  padding: theme.spacing["0.5"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  borderRadius: theme.radius.md,
  boxShadow: "0 0.5rem 1.25rem rgb(32 36 42 / 0.12)",
  overflow: "visible",
  // Anchor positioning is the only layout mechanism. `inset: auto` keeps the
  // popover from being centered by the UA default while anchored.
  "@supports (position-area: block-end)": {
    positionArea: "block-end span-inline-start",
    positionTryFallbacks: "flip-block, flip-inline, flip-block flip-inline",
    inset: "auto",
  },
  // CSS-only fallback for browsers without anchor positioning (no resize
  // listener, no coordinate math).
  "@supports not (position-area: block-end)": {
    position: "fixed",
    insetBlockStart: "4rem",
    insetInlineEnd: "1rem",
  },
  // Popover is a top-layer element; hide it entirely where :popover-open is
  // unsupported so the fallback never shows a static panel.
  "@supports not selector(:popover-open)": {
    display: "none",
  },
});

const listStyle = css({
  display: "flex",
  flexDirection: "column",
});

const itemStyle = css({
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
    background: controlBgHover,
  },
});

const separatorStyle = css({
  border: 0,
  borderBlockStart: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  marginBlock: theme.spacing["0.5"],
  marginInline: theme.spacing["2"],
});

// Provider: publishes one stable model object. Ids are exposed via getters so
// late prop changes stay visible; slots (trigger/popover/open/...) mutate in
// place. The object identity never changes, so consumers can read it once.
export function Context(handle: Handle<MenuContextProps, MenuContextValue>) {
  const fallbackId = createId("menu");

  const model: MenuContextValue = {
    get id() {
      return handle.props.id ?? fallbackId;
    },
    get triggerId() {
      return handle.props.triggerId ?? `${this.id}-trigger`;
    },
    trigger: undefined,
    popover: undefined,
    open: false,
    enterOnOpen: false,
    items: new Set<HTMLElement>(),
    registerTrigger(node) {
      this.trigger = node;
    },
    unregisterTrigger(node) {
      if (this.trigger === node) this.trigger = undefined;
    },
    registerPopover(node) {
      this.popover = node;
    },
    unregisterPopover(node) {
      if (this.popover === node) this.popover = undefined;
    },
    registerItem(node) {
      this.items.add(node);
    },
    unregisterItem(node) {
      this.items.delete(node);
    },
    setOpen(open) {
      this.open = open;
      this.trigger?.setAttribute("aria-expanded", String(open));
    },
    close() {
      this.popover?.hidePopover();
    },
    firstItem() {
      for (const item of this.items) {
        if (
          !item.matches(":disabled") &&
          item.getAttribute("aria-disabled") !== "true"
        ) {
          return item;
        }
      }
      return undefined;
    },
    orderedItems() {
      return Array.from(this.items).filter(
        (item) =>
          !item.matches(":disabled") &&
          item.getAttribute("aria-disabled") !== "true",
      );
    },
  };

  handle.context.set(model);
  return () => handle.props.children;
}

function getContext(handle: {
  context: { get: Handle["context"]["get"] };
}): MenuContextValue {
  let context = handle.context.get(Context);
  if (!context) {
    throw new Error("Menu components must be rendered inside <Menu.Context>.");
  }
  return context;
}

export function Portal(handle: Handle<{ children?: RemixNode }>) {
  return () => {
    getContext(handle);
    // Native popovers are promoted to the top layer, so no DOM move is needed.
    // Keeping the popover as the trigger's next sibling also avoids the implicit
    // aria-details relationship.
    return <>{handle.props.children}</>;
  };
}

// trigger(): native invoker commands toggle the popover. JS only tracks whether
// to focus the first item on open (keyboard entry) and clears the pointer flag.
const trigger = createMixin<HTMLButtonElement>((handle) => {
  const context = getContext(handle);

  let node: HTMLButtonElement | undefined;

  handle.addEventListener("insert", ({ node: inserted }) => {
    node = inserted as HTMLButtonElement;
    context.registerTrigger(node);

    // Pointer interaction should not auto-focus the first item on open.
    node.addEventListener(
      "pointerdown",
      () => {
        context.enterOnOpen = false;
      },
      { signal: handle.signal },
    );

    node.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          if (context.open) {
            context.firstItem()?.focus();
          } else {
            context.enterOnOpen = true;
            node?.click();
          }
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          context.enterOnOpen = true;
        }
      },
      { signal: handle.signal },
    );
  });

  handle.addEventListener("remove", () => {
    if (node) context.unregisterTrigger(node);
    node = undefined;
  });

  return (currentProps) => [
    attrs({
      type: currentProps.type ?? "button",
      id: context.triggerId,
      commandfor: context.id,
      command: "toggle-popover",
      "aria-haspopup": "menu",
      "aria-controls": context.id,
      "aria-expanded": "false",
    }),
  ];
});

// popover(): native popover + toggle/focusout handling. Focus returns to the
// trigger by default; focusout closes when focus leaves both popover and trigger.
const popover = createMixin<HTMLElement>((handle) => {
  const context = getContext(handle);

  let node: HTMLElement | undefined;

  handle.addEventListener("insert", ({ node: inserted }) => {
    node = inserted as HTMLElement;
    context.registerPopover(node);

    node.addEventListener(
      "toggle",
      (event) => {
        const open = (event as ToggleEvent).newState === "open";
        context.setOpen(open);
        if (open && context.enterOnOpen) {
          context.enterOnOpen = false;
          context.firstItem()?.focus();
        }
        if (!open) {
          context.enterOnOpen = false;
        }
      },
      { signal: handle.signal },
    );

    node.addEventListener(
      "focusout",
      (event) => {
        const related = (event as FocusEvent).relatedTarget as Node | null;
        // Null or returning to the trigger means "stay open".
        if (!related || related === context.trigger) return;
        const triggerContains = context.trigger?.contains(related) ?? false;
        if (!node?.contains(related) && !triggerContains) {
          context.close();
        }
      },
      { signal: handle.signal },
    );
  });

  handle.addEventListener("remove", () => {
    if (node) context.unregisterPopover(node);
    node = undefined;
  });

  return () => [
    attrs({
      popover: "auto",
      id: context.id,
      "data-menu-popover": "",
    }),
    popoverStyle,
  ];
});

// list(): native focusgroup handles keyboard movement; the fallback below only
// runs when `focusGroup` is missing from HTMLElement.prototype. Hover-focus is
// always wired so arrow-key continuation follows the pointer.
const list = createMixin<HTMLElement>((handle) => {
  const context = getContext(handle);

  let node: HTMLElement | undefined;

  handle.addEventListener("insert", ({ node: inserted }) => {
    node = inserted as HTMLElement;

    // Hovering an item focuses it (mouse only), so subsequent arrow keys start
    // from the item under the pointer.
    node.addEventListener(
      "pointermove",
      (event) => {
        const pointerEvent = event as PointerEvent;
        if (pointerEvent.pointerType !== "mouse") return;
        const target = pointerEvent.target as HTMLElement | null;
        let found: HTMLElement | undefined;
        for (const item of context.items) {
          if (item === target || item.contains(target)) {
            found = item;
            break;
          }
        }
        const active = node?.ownerDocument.activeElement as HTMLElement | null;
        if (found && active !== found) {
          found.focus({ preventScroll: true });
        }
      },
      { signal: handle.signal },
    );

    // Only install the keyboard fallback when the browser lacks focusgroup.
    if (
      typeof HTMLElement !== "undefined" &&
      !("focusGroup" in HTMLElement.prototype)
    ) {
      node.addEventListener(
        "keydown",
        (event) => {
          const keyboardEvent = event as KeyboardEvent;
          if (
            !["ArrowDown", "ArrowUp", "Home", "End"].includes(keyboardEvent.key)
          ) {
            return;
          }
          const all = context.orderedItems();
          const active = node?.ownerDocument
            .activeElement as HTMLElement | null;
          const current = active ? all.indexOf(active) : -1;
          if (current < 0) return;
          keyboardEvent.preventDefault();
          const next =
            keyboardEvent.key === "Home"
              ? 0
              : keyboardEvent.key === "End"
                ? all.length - 1
                : (current +
                    (keyboardEvent.key === "ArrowUp" ? -1 : 1) +
                    all.length) %
                  all.length;
          all[next]?.focus({ preventScroll: true });
        },
        { signal: handle.signal },
      );
    }
  });

  return () => [
    attrs({
      role: "menu",
      "aria-labelledby": context.triggerId,
      focusgroup: "menu nomemory",
    }),
    listStyle,
  ];
});

// item(): registers itself on insert and unregisters on cleanup, so the
// keyboard fallback and hover-focus use the live registry instead of
// querySelectorAll. Click closes the popover and invokes the optional onSelect.
const itemMixin = createMixin<
  HTMLButtonElement,
  [{ onSelect?: (event: MouseEvent) => void } | undefined]
>((handle) => {
  const context = getContext(handle);

  let node: HTMLButtonElement | undefined;

  handle.addEventListener("insert", ({ node: inserted }) => {
    node = inserted as HTMLButtonElement;
    context.registerItem(node);
  });

  handle.addEventListener("remove", () => {
    if (node) context.unregisterItem(node);
    node = undefined;
  });

  return (options, currentProps) => [
    attrs({
      type: currentProps.type ?? "button",
      role: "menuitem",
    }),
    itemStyle,
    on("click", (event) => {
      context.close();
      options?.onSelect?.(event);
    }),
  ];
});

// Wrapper so `Menu.item()` and `Menu.item({ onSelect })` both work without the
// caller having to pass a positional currentProps.
export function item(options?: { onSelect?: (event: MouseEvent) => void }) {
  return itemMixin(options);
}

const separator = createMixin<HTMLHRElement>((handle) => {
  return () => [attrs({ role: "separator" }), separatorStyle];
});

export const Menu = {
  Context,
  Portal,
  trigger,
  popover,
  list,
  item,
  separator,
};
