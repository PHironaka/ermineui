/** The SHA-256 of a string, as 64 lowercase hex digits. Uses the browser's (or Node's) Web Crypto. */
export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * A `verify` for PasswordGate that checks against a SHA-256 hash, so the password itself is not in
 * your code. Make the hash with `await sha256('the password')` once, or
 * `printf %s 'the password' | shasum -a 256`.
 *
 * This only keeps the content out of view. Anything shipped to the browser can be read by someone
 * who looks, and a short password can be guessed from its hash. For content that must stay
 * private, check the password on your server and fetch the content after it says yes.
 */
export function matchesHash(hash: string): (password: string) => Promise<boolean> {
  const expected = hash.trim().toLowerCase()
  return async (password) => (await sha256(password)) === expected
}
