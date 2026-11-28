import { clientEntry, css, on, type Handle } from "remix/component";

import {
  focusRingStyle,
  inputStyle,
  labelStyle,
  textStyle,
} from "../../ui/public/styles.ts";
import { media, theme } from "../../ui/public/theme.ts";

export interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  autocomplete: "current-password" | "new-password";
  hint?: string;
  minLength?: number;
  maxLength?: number;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  enterKeyHint?: "next" | "done";
}

type PasswordToggleProps = Omit<PasswordFieldProps, "label">;

// Without JavaScript the toggle cannot do anything, so don't show an inert
// control. Browsers with scripting enabled still render it.
const noScriptStyle = css({
  [media.scriptingNone]: { display: "none" },
});

const labelRowStyle = css({
  display: "flex",
  alignItems: "baseline",
  justifyContent: "space-between",
  gap: theme.spacing["3"],
});

const toggleStyle = css({
  appearance: "none",
  border: 0,
  paddingBlock: theme.spacing["3"],
  paddingInline: theme.spacing["3"],
  minHeight: theme.control["12"],
  font: "inherit",
  fontSize: theme.font.size.xs,
  color: theme.color["blue-600"],
  background: "transparent",
  cursor: "pointer",
  '&[aria-pressed="true"]': {
    background: `color-mix(in oklab, ${theme.color["blue-600"]} 14%, ${theme.color.white})`,
    borderRadius: theme.radius.sm,
    textDecoration: "underline",
  },
});

const rowWrapStyle = css({ flexWrap: "wrap" });
const contentsStyle = css({ display: "contents" });
const toggleOrderStyle = css({ order: 2 });
const hintOrderStyle = css({ order: 3, flexBasis: "100%" });
const inputOrderStyle = css({ order: 4, flexBasis: "100%" });

// Only the toggle and the input need hydration. The label and hint stay in the
// server-rendered wrapper; the display:contents wrapper lets the hydrated pair
// participate in the label row's flex layout at their visual positions.
export const PasswordToggle = clientEntry(
  import.meta.url,
  function PasswordToggle(handle: Handle<PasswordToggleProps>) {
    let visible = false;

    return () => {
      let {
        id,
        name,
        autocomplete,
        minLength,
        maxLength,
        required = true,
        invalid,
        describedBy,
        enterKeyHint,
        hint,
      } = handle.props;

      // Everything except `type` is identical for both states. `type` is kept
      // as a literal on each <input> below because Remix types <input> as a
      // discriminated union keyed on `type`. Both branches share a key, so the
      // reconciler reuses the same DOM node — typed value and focus survive a
      // toggle.
      let inputProps = {
        id,
        name,
        autoComplete: autocomplete,
        minLength,
        maxLength,
        required,
        enterKeyHint,
        "aria-invalid": invalid ? true : undefined,
        "aria-describedby":
          [hint ? `${id}-hint` : null, describedBy].filter(Boolean).join(" ") ||
          undefined,
        mix: [inputStyle, inputOrderStyle, focusRingStyle],
      };

      return (
        <div mix={contentsStyle}>
          <button
            type="button"
            mix={[
              toggleStyle,
              toggleOrderStyle,
              noScriptStyle,
              focusRingStyle,
              on("click", () => {
                visible = !visible;
                handle.update();
              }),
            ]}
            aria-pressed={visible}
            aria-controls={id}
          >
            {visible ? "Hide password" : "Show password"}
          </button>
          {visible ? (
            <input key="password" {...inputProps} type="text" />
          ) : (
            <input key="password" {...inputProps} type="password" />
          )}
        </div>
      );
    };
  },
);

export function PasswordField(handle: Handle<PasswordFieldProps>) {
  return () => {
    let { id, label, hint, required = true, ...props } = handle.props;

    return (
      <div mix={[labelRowStyle, rowWrapStyle]}>
        <label htmlFor={id} mix={labelStyle}>
          {label} {required ? <span aria-hidden="true">*</span> : null}
        </label>
        <PasswordToggle {...props} id={id} hint={hint} required={required} />
        {hint ? (
          <p id={`${id}-hint`} mix={[textStyle, hintOrderStyle]}>
            {hint}
          </p>
        ) : null}
      </div>
    );
  };
}
