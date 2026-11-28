import * as assert from 'remix/assert'
import { render } from 'remix/component/test'
import { describe, it } from 'remix/test'

import { PasswordField } from './password-field.tsx'

const passwordProps = {
  id: 'password',
  name: 'password',
  label: 'Password',
  autocomplete: 'current-password',
} as const

describe('PasswordField', () => {
  it('toggles the input type and aria-pressed on each click', async (t) => {
    let { $, act, cleanup } = render(<PasswordField {...passwordProps} />)
    t.after(cleanup)

    let button = $('button')
    let input = $('input')
    assert.ok(button instanceof HTMLButtonElement)
    assert.ok(input instanceof HTMLInputElement)

    assert.equal(input.type, 'password')
    assert.equal(button.getAttribute('aria-pressed'), 'false')
    assert.equal(button.textContent?.trim(), 'Show password')

    await act(() => button.click())

    assert.equal(input.type, 'text')
    assert.equal(button.getAttribute('aria-pressed'), 'true')
    assert.equal(button.textContent?.trim(), 'Show password')

    await act(() => button.click())

    assert.equal(input.type, 'password')
    assert.equal(button.getAttribute('aria-pressed'), 'false')
    assert.equal(button.textContent?.trim(), 'Show password')
  })

  it('retains the typed value and focus across a toggle', async (t) => {
    let { $, act, cleanup } = render(<PasswordField {...passwordProps} />)
    t.after(cleanup)

    let button = $('button')
    let input = $('input')
    assert.ok(button instanceof HTMLButtonElement)
    assert.ok(input instanceof HTMLInputElement)

    let typed = 'correct-horse-battery-staple'
    input.value = typed
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.focus()
    assert.equal(document.activeElement, input)

    await act(() => button.click())

    assert.equal(input.type, 'text')
    assert.equal(input.value, typed)
    assert.equal(document.activeElement, input)

    await act(() => button.click())

    assert.equal(input.type, 'password')
    assert.equal(input.value, typed)
    assert.equal(document.activeElement, input)
  })
})
