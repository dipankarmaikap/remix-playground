import { clientEntry, ref, type Handle } from "remix/component";

// The flash notice is rendered in the initial response after a redirect. A live
// region that is already populated at that point is not announced reliably, so
// hydration moves focus to the notice instead, which makes screen readers read
// it alongside the sign-in form.
export const FocusNotice = clientEntry(
  import.meta.url,
  function FocusNotice(_handle: Handle) {
    return () => (
      <span
        hidden
        aria-hidden="true"
        mix={ref((_node, signal) => {
          if (signal.aborted) return;
          document.querySelector<HTMLElement>("[data-flash-notice]")?.focus();
        })}
      />
    );
  },
);
