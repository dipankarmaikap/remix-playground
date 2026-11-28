import { clientEntry, css, on, type Handle } from 'remix/component'

import {
  fieldStyle,
  inputStyle,
  labelRowStyle,
  labelStyle,
  toggleStyle,
} from '../../ui/styles.ts'

export interface PasswordFieldProps {
  id: string
  name: string
  label: string
  autocomplete: 'current-password' | 'new-password'
  minLength?: number
  required?: boolean
  invalid?: boolean
  describedBy?: string
  enterKeyHint?: 'next' | 'done'
}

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
        minLength,
        required = true,
        invalid,
        describedBy,
        enterKeyHint,
      } = handle.props

      return (
        <div mix={fieldStyle}>
          <div mix={labelRowStyle}>
            <label htmlFor={id} mix={labelStyle}>
              {label} <span aria-hidden="true">*</span>
            </label>
            <button
              type="button"
              mix={[
                toggleStyle,
                on('click', () => {
                  visible = !visible
                  handle.update()
                }),
              ]}
              aria-pressed={visible}
              aria-controls={id}
            >
              {visible ? 'Hide password' : 'Show password'}
            </button>
          </div>
          <input
            {...({
              id,
              name,
              type: visible ? 'text' : 'password',
              autoComplete: autocomplete,
              minLength,
              required,
              enterKeyHint,
              'aria-invalid': invalid ? true : undefined,
              'aria-describedby': describedBy,
            } as any)}
            mix={inputStyle}
          />
        </div>
      )
    }
  },
)
