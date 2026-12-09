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
import { media, theme } from "./theme.ts";

// Select follows the same primitive shape as Menu: a context provider plus
// trigger/popover/list/item mixins. The feature component that renders the
// parts must be the clientEntry boundary (see OrganizationSwitcher,
// EditRoleDrawer, and InviteDrawer), because mixins do not survive serialized
// client-entry props.

export interface SelectContextProps {
  id?: string;
  triggerId?: string;
  children?: RemixNode;
}

export interface SelectContextValue {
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

// Same popover mechanics as Menu. Options may be longer than the trigger, so
// the panel is content-sized: it never shrinks below the trigger, grows past it
// for long labels, and caps out before it can overflow the viewport. Anchor
// positioning stays declarative; there is no measuring or coordinate math.
const popoverStyle = css({
  inlineSize: "max-content",
  minInlineSize: "12rem",
  maxInlineSize: "min(20rem, calc(100vw - 1rem))",
  maxBlockSize: "18rem",
  margin: 0,
  padding: theme.spacing["0.5"],
  overflowX: "hidden",
  overflowY: "auto",
  background: theme.color.white,
  // Hairline border like Menu's panel (gray-200); the trigger and inputs
  // keep the darker gray-500 control border.
  border: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  borderRadius: theme.radius.md,
  boxShadow: "0 0.5rem 1.25rem rgb(32 36 42 / 0.12)",
  "@supports (position-area: block-end)": {
    positionArea: "block-end span-inline-start",
    positionTryFallbacks: "flip-block, flip-inline, flip-block flip-inline",
    inset: "auto",
    minInlineSize: "anchor-size(inline)",
  },
  "@supports not (position-area: block-end)": {
    position: "fixed",
    insetBlockStart: "4rem",
    insetInlineEnd: "1rem",
  },
  "@supports not selector(:popover-open)": {
    display: "none",
  },
});

// Stacked up/down chevrons: the familiar select affordance. Drawing it as a
// mask keeps the glyph in currentColor, so it follows hover and forced colors.
const indicatorMask = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 6l4-4 4 4'/%3E%3Cpath d='M4 10l4 4 4-4'/%3E%3C/svg%3E")`;

const triggerStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing["2"],
  inlineSize: "100%",
  minInlineSize: 0,
  minBlockSize: theme.control["12"],
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  textAlign: "start",
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover, &[aria-expanded='true']": {
    background: controlBgHover,
  },
  "&::after": {
    content: '""',
    flex: "none",
    inlineSize: "1rem",
    blockSize: "1rem",
    background: "currentColor",
    maskImage: indicatorMask,
    maskRepeat: "no-repeat",
    maskPosition: "center",
    maskSize: "contain",
    [media.forcedColors]: { background: "CanvasText" },
  },
  '&[aria-invalid="true"]': { borderColor: theme.color["red-600"] },
});

const listStyle = css({
  display: "flex",
  flexDirection: "column",
});

const itemBaseStyle = {
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["2"],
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
} as const;

// Leading check (default): plain-text options get a reserved lane for the ✓
// so the label does not shift between selected and unselected rows.
const itemStartStyle = css({
  ...itemBaseStyle,
  "&::before": {
    content: '""',
    flex: "none",
    inlineSize: "1rem",
    color: theme.color["blue-600"],
  },
  '&[aria-selected="true"]': {
    fontWeight: theme.font.weight.semibold,
    background: `color-mix(in oklab, ${theme.color["blue-600"]} 8%, ${theme.color.white})`,
  },
  '&[aria-selected="true"]::before': {
    content: '"✓"',
  },
  "&:hover": {
    background: controlBgHover,
  },
});

// Trailing check: rich options (avatar tile plus stacked text) keep the
// leading edge for their own content, so the ✓ sits at the end instead. The
// wider gap matches the tile-to-text rhythm of those rows, and the selected
// tint survives hover so the active row never reads as a plain hover state.
const itemEndStyle = css({
  ...itemBaseStyle,
  gap: theme.spacing["3"],
  "&::after": {
    content: '""',
    flex: "none",
    inlineSize: "1rem",
    textAlign: "center",
    color: theme.color["blue-600"],
  },
  '&[aria-selected="true"]': {
    fontWeight: theme.font.weight.semibold,
    background: `color-mix(in oklab, ${theme.color["blue-600"]} 6%, ${theme.color.white})`,
  },
  '&[aria-selected="true"]::after': {
    content: '"✓"',
  },
  "&:hover": {
    background: controlBgHover,
  },
  '&[aria-selected="true"]:hover': {
    background: `color-mix(in oklab, ${theme.color["blue-600"]} 10%, ${theme.color.white})`,
  },
});

// Provider: one stable model object. The trigger, popover, and items register
// themselves so focus movement and close behavior never query the DOM.
export function Context(
  handle: Handle<SelectContextProps, SelectContextValue>,
) {
  const fallbackId = createId("select");

  const model: SelectContextValue = {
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
      const enabled = this.orderedItems();
      return (
        enabled.find((item) => item.getAttribute("aria-selected") === "true") ??
        enabled[0]
      );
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
}): SelectContextValue {
  let context = handle.context.get(Context);
  if (!context) {
    throw new Error(
      "Select components must be rendered inside <Select.Context>.",
    );
  }
  return context;
}

export function Portal(handle: Handle<{ children?: RemixNode }>) {
  return () => {
    getContext(handle);
    // Native popovers move themselves to the top layer, so no DOM move is
    // needed. Keeping the popover next to the trigger also preserves the
    // implicit anchor relationship.
    return <>{handle.props.children}</>;
  };
}

// trigger(): a select-only combobox. Native invoker commands toggle the
// popover; JS only tracks whether to focus an option when the keyboard opened
// it and clears that flag for pointer interaction.
const trigger = createMixin<HTMLButtonElement>((handle) => {
  const context = getContext(handle);

  let node: HTMLButtonElement | undefined;

  handle.addEventListener("insert", ({ node: inserted }) => {
    node = inserted as HTMLButtonElement;
    context.registerTrigger(node);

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
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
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
      role: "combobox",
      "aria-haspopup": "listbox",
      "aria-controls": context.id,
      "aria-expanded": "false",
    }),
    triggerStyle,
  ];
});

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
      "data-select-popover": "",
    }),
    popoverStyle,
  ];
});

const list = createMixin<HTMLElement>((handle) => {
  const context = getContext(handle);

  let node: HTMLElement | undefined;

  handle.addEventListener("insert", ({ node: inserted }) => {
    node = inserted as HTMLElement;

    // Hover-focus keeps arrow-key continuation aligned with the pointer.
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

    // Fallback only for browsers without native focusgroup.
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
      role: "listbox",
      "aria-labelledby": context.triggerId,
      focusgroup: "listbox nomemory",
    }),
    listStyle,
  ];
});

export interface SelectItemOptions {
  onSelect?: (value: string, event: MouseEvent) => void;
  /**
   * Where the selected check sits. "start" (default) reserves a leading lane
   * for plain-text options; "end" trails after rich option content such as
   * an avatar tile and stacked name/role text.
   */
  indicator?: "start" | "end";
}

// item(): registers itself for keyboard navigation and closes the popover on
// activation. The host keeps its native button behavior, so a type="submit"
// item still submits the form that contains it.
const itemMixin = createMixin<
  HTMLButtonElement,
  [SelectItemOptions | undefined]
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
      role: "option",
      "aria-selected": String(
        currentProps.selected ?? currentProps["aria-selected"] ?? false,
      ),
    }),
    options?.indicator === "end" ? itemEndStyle : itemStartStyle,
    on("click", (event) => {
      context.close();
      options?.onSelect?.(String(currentProps.value ?? ""), event);
    }),
  ];
});

// Wrapper so `Select.item()` and `Select.item({ onSelect })` both work without
// the caller passing a positional currentProps.
export function item(options?: SelectItemOptions) {
  return itemMixin(options);
}

export const Select = {
  Context,
  Portal,
  trigger,
  popover,
  list,
  item,
};
