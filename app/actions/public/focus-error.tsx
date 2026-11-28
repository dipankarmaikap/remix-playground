import { clientEntry, ref, type Handle } from "remix/component";

// A failed POST re-renders the page with the error already in the document,
// so a live region that merely appears is not announced reliably. Hydrating
// this tiny entry moves focus to the first invalid field (or the form-level
// error) so the message is read with the control that receives focus.
export const FocusError = clientEntry(
  import.meta.url,
  function FocusError(_handle: Handle) {
    return () => (
      <span
        hidden
        aria-hidden="true"
        mix={ref((_node, signal) => {
          if (signal.aborted) return;
          let target =
            document.querySelector<HTMLElement>('[aria-invalid="true"]') ??
            document.querySelector<HTMLElement>("[data-form-error]");
          target?.focus();
        })}
      />
    );
  },
);
