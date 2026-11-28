/** Read a single text field from form data, returning '' when absent or non-text. */
export function readText(formData: FormData, name: string): string {
  let value = formData.get(name)
  return typeof value === 'string' ? value : ''
}
