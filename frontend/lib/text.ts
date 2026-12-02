/**
 * One set of input rules for the whole app.
 *
 * Names (projects, providers, searches): no leading space and never two spaces in a row while typing;
 * trimmed when the user leaves the field or submits. Identifiers (keys, model ids, URLs, file names):
 * no whitespace at all. Free text (code, notes, chat) is never rewritten; only its ends are trimmed on send.
 */

export const NAME_MAX = 100
export const SEARCH_MAX = 120

/** Apply while typing: runs of whitespace become one space and the value cannot start with one. */
export const typingName = (value: string) => value.replace(/\s+/g, ' ').replace(/^ /, '')

/** Apply on blur and submit. */
export const cleanName = (value: string) => value.replace(/\s+/g, ' ').trim()

/** Identifiers never contain whitespace (pasted keys often carry spaces or a trailing newline). */
export const cleanToken = (value: string) => value.replace(/\s+/g, '')

export function nameError(value: string, label: string, max = NAME_MAX): string | null {
  const name = cleanName(value)
  if (!name) return `${label} is required.`
  if (name.length > max) return `${label} must be ${max} characters or fewer.`
  return null
}

/** Rules for a new or renamed project file. `taken` holds the other file names in the project. */
export function fileNameError(value: string, taken: string[]): string | null {
  if (!value) return 'File name is required.'
  if (value.length > 100) return 'File name must be 100 characters or fewer.'
  if (/\s/.test(value)) return 'File names cannot contain spaces.'
  if (!/^[A-Za-z0-9_.-]+$/.test(value)) return 'Use only letters, numbers, dots, dashes and underscores.'
  if (value.startsWith('.') || value.includes('..')) return 'A file name cannot start with a dot or contain two dots in a row.'
  if (!/\.[A-Za-z0-9]+$/.test(value)) return 'Add a file extension, for example helper.h or notes.md.'
  if (taken.some(name => name.toLowerCase() === value.toLowerCase())) return `A file named ${value} already exists.`
  return null
}

export function baseUrlError(value: string): string | null {
  if (!value) return 'Base URL is required for a custom provider.'
  let url: URL
  try { url = new URL(value) } catch { return 'Enter a full URL, for example http://localhost:11434/v1.' }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'The base URL must start with http:// or https://.'
  if (url.username || url.password) return 'Do not put credentials in the URL; use the API key field.'
  return null
}

export function integerError(value: string, label: string, min: number, max: number): string | null {
  if (!/^\d+$/.test(value)) return `${label} must be a whole number.`
  const number = Number(value)
  if (number < min || number > max) return `${label} must be between ${min} and ${max}.`
  return null
}
