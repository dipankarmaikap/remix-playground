import { clientEntry, ref, type Handle } from "remix/component";

// Native form submission has no pending UI: a slow POST leaves the page
// unchanged, so impatient double-clicks can submit twice. Installing this once
// per document marks the form busy and disables its submit controls after the
// browser has accepted the submit (the submit event only fires for valid
// forms). Controls are restored when the page comes back from the bfcache.
export function installFormPending(doc: Document, signal: AbortSignal) {
  function reset() {
    for (let button of doc.querySelectorAll<HTMLButtonElement>(
      'button[data-form-pending="true"]',
    )) {
      button.disabled = false;
      delete button.dataset.formPending;
    }
    for (let form of doc.querySelectorAll<HTMLFormElement>(
      'form[aria-busy="true"]',
    )) {
      form.removeAttribute("aria-busy");
    }
  }

  doc.addEventListener(
    "submit",
    (event) => {
      if (!(event.target instanceof HTMLFormElement)) return;
      if (event.defaultPrevented) return;

      for (let button of event.target.querySelectorAll<
        HTMLButtonElement | HTMLInputElement
      >('button[type="submit"], input[type="submit"]')) {
        // A named submit button contributes its name/value to the POST (the
        // organization switcher posts each option this way). Disabling it would
        // drop that data, so leave those alone.
        if (button.name) continue;
        // Remember only buttons we disabled ourselves; reset() must not
        // re-enable controls the server rendered as disabled.
        if (button.disabled) continue;
        button.dataset.formPending = "true";
        button.disabled = true;
      }
      event.target.setAttribute("aria-busy", "true");
    },
    { signal },
  );

  // Restoring a page from the bfcache keeps the disabled buttons from the
  // pre-submit state, so reset them when the page is shown again.
  doc.defaultView?.addEventListener("pageshow", reset, { signal });
}

export const FormPending = clientEntry(
  import.meta.url,
  function FormPending(_handle: Handle) {
    return () => (
      <span
        hidden
        aria-hidden="true"
        mix={ref((_node, signal) => {
          if (signal.aborted) return;
          installFormPending(document, signal);
        })}
      />
    );
  },
);
