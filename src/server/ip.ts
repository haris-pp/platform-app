// Checks an IP address or range typed by a developer.

import { isIP } from 'node:net'

export type IpCheck = { ok: true; value: string } | { ok: false; error: string }

/**
 * Accepts a single address (203.0.113.7, 2001:db8::1) or a small range
 * (203.0.113.0/24 or narrower, IPv6 /64 or narrower).
 */
export function checkIp(input: string): IpCheck {
  const text = input.trim()
  const [address, prefixText, extra] = text.split('/')
  if (extra !== undefined || !address) return { ok: false, error: 'Enter an IP address like 203.0.113.7.' }

  const version = isIP(address)
  if (version === 0) return { ok: false, error: `"${address}" is not a valid IP address.` }

  const max = version === 4 ? 32 : 128
  const smallest = version === 4 ? 24 : 64
  let prefix = max
  if (prefixText !== undefined) {
    if (!/^\d{1,3}$/.test(prefixText)) return { ok: false, error: 'The range after "/" must be a number.' }
    prefix = Number(prefixText)
    if (prefix > max) return { ok: false, error: `The range after "/" must be ${max} or less.` }
    if (prefix < smallest) {
      return { ok: false, error: `Ranges larger than /${smallest} are not allowed. Add your server IPs instead.` }
    }
  }

  const lower = address.toLowerCase()
  if (lower === '0.0.0.0' || lower === '::' || lower.startsWith('127.') || lower === '::1') {
    return { ok: false, error: 'Use the public IP address of your server.' }
  }

  return { ok: true, value: prefix === max ? address : `${address}/${prefix}` }
}
