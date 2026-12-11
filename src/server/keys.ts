// API keys, in exactly the same format as the gateway (platform-api, keys/generate.go):
//   fk_live_ + 43 characters (32 random bytes, base64url without padding)
// We store only the first 16 characters (shown in lists) and the SHA-256 hash.
// The full key is shown to the developer once and never stored.

import { createHash, randomBytes } from 'node:crypto'

const KEY_PREFIX = 'fk_live_'
const PREFIX_LENGTH = KEY_PREFIX.length + 8 // e.g. "fk_live_a1B2c3D4"

export function generateApiKey() {
  const plain = KEY_PREFIX + randomBytes(32).toString('base64url')
  return { plain, prefix: plain.slice(0, PREFIX_LENGTH), hash: hashApiKey(plain) }
}

export function hashApiKey(plain: string) {
  return createHash('sha256').update(plain).digest('hex')
}
