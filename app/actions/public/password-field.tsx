import { clientEntry, css, on, type Handle } from 'remix/component'

import {
  fieldStyle,
  inputStyle,
  labelRowStyle,
  labelStyle,
  textStyle,
  toggleStyle,
} from '../../ui/styles.ts'

export interface PasswordFieldProps {
  id: string
  name: string
  label: string
  autocomplete: 'current-password' | 'new-password'
  hint?: string
  minLength?: number
  maxLength?: number
  required?: boolean
  invalid?: boolean
  describedBy?: string
  enterKeyHint?: 'next' | 'done'
}

// Without JavaScript the toggle cannot do anything, so don't show an inert
// control. Browsers with scripting enabled still render it.
const noScriptStyle = css({
  '@media (scripting: none)': { display: 'none' },
})

// Hydration only adds the show/hide toggle; the labeled input is rendered on
// the server too, so the form works without JavaScript.
export const PasswordField = clientEntry(
  import.meta.url,
  function PasswordField(handle: Handle<PasswordFieldProps>) {
    let visible = false

    return () => {
      let {
        id,
        name,
        label,
        autocomplete,
        hint,
        minLength,
        maxLength,
        required = true,
        invalid,
        describedBy,
        enterKeyHint,
      } = handle.props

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
        'aria-invalid': invalid ? true : undefined,
        'aria-describedby': [hint ? `${id}-hint` : null, describedBy].filter(Boolean).join(' ') || undefined,
        mix: inputStyle,
      }

      return (
        <div mix={fieldStyle}>
          <div mix={labelRowStyle}>
            <label htmlFor={id} mix={labelStyle}>
              {label} {required ? <span aria-hidden="true">*</span> : null}
            </label>
            <button
              type="button"
              mix={[
                toggleStyle,
                noScriptStyle,
                on('click', () => {
                  visible = !visible
                  handle.update()
                }),
              ]}
              aria-pressed={visible}
              aria-controls={id}
            >
              Show password
            </button>
          </div>
          {hint ? (
            <p id={`${id}-hint`} mix={textStyle}>
              {hint}
            </p>
          ) : null}
          {visible ? (
            <input key="password" {...inputProps} type="text" />
          ) : (
            <input key="password" {...inputProps} type="password" />
          )}
        </div>
      )
    }
  },
)
