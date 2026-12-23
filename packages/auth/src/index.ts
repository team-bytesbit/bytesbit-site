/**
 * Shared Web Crypto auth utilities (Node 22+ & Cloudflare Workers compatible).
 * Enforces Cloudflare Workers' 100,000 PBKDF2 iteration hard cap + optional
 * HMAC-SHA256 server-side pepper for defense-in-depth.
 */
export const SESSION_COOKIE_NAME = 'bb_vault_session'
export const MAX_WORKERS_PBKDF2_ITERATIONS = 100_000
export const HASH_ALGO_PEPPERED = 'pbkdf2-sha256-pepper'
export const HASH_ALGO_LEGACY = 'pbkdf2-sha256'

const DUMMY_SALT_HEX = '0123456789abcdef0123456789abcdef'
const DUMMY_HASH_HEX = '00'.repeat(32)

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim()
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(clean)) {
    return new Uint8Array(0)
  }
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return bytesToHex(bytes)
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return bytesToHex(new Uint8Array(digest))
}

async function applyPepper(password: string, pepper?: string): Promise<Uint8Array> {
  const enc = new TextEncoder()
  if (!pepper) return enc.encode(password)
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(password))
  return new Uint8Array(mac)
}

async function derivePbkdf2(
  inputBytes: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  byteLength = 32
): Promise<Uint8Array> {
  const safeIterations = Math.min(Math.max(iterations, 1), MAX_WORKERS_PBKDF2_ITERATIONS)
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    inputBytes as BufferSource,
    'PBKDF2',
    false,
    ['deriveBits']
  )

  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: safeIterations,
      hash: 'SHA-256'
    },
    keyMaterial,
    byteLength * 8
  )

  return new Uint8Array(derived)
}

export interface ParsedStoredHash {
  algo: string
  iterations: number
  saltHex: string
  hashHex: string
  isLegacyFormat: boolean
}

export function parseStoredHash(storedHash: string, fallbackSaltHex = ''): ParsedStoredHash | null {
  const trimmed = storedHash.trim()
  if (trimmed.includes('$')) {
    const parts = trimmed.split('$')
    if (parts.length !== 4) return null
    const [algo, iterStr, saltHex, hashHex] = parts
    const iterations = Number.parseInt(iterStr || '', 10)
    if (!algo || !Number.isFinite(iterations) || iterations < 1 || !saltHex || !hashHex) {
      return null
    }
    return { algo, iterations, saltHex, hashHex, isLegacyFormat: false }
  }
  if (!fallbackSaltHex || !trimmed) return null
  return {
    algo: HASH_ALGO_LEGACY,
    iterations: MAX_WORKERS_PBKDF2_ITERATIONS,
    saltHex: fallbackSaltHex,
    hashHex: trimmed,
    isLegacyFormat: true
  }
}

export async function hashPassword(
  password: string,
  pepper?: string,
  iterations = MAX_WORKERS_PBKDF2_ITERATIONS
): Promise<{ storedHash: string; saltHex: string; algo: string }> {
  const safeIterations = Math.min(iterations, MAX_WORKERS_PBKDF2_ITERATIONS)
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  const input = await applyPepper(password, pepper)
  const derived = await derivePbkdf2(input, salt, safeIterations, 32)
  const saltHex = bytesToHex(salt)
  const hashHex = bytesToHex(derived)
  const algo = pepper ? HASH_ALGO_PEPPERED : HASH_ALGO_LEGACY
  return {
    storedHash: `${algo}$${safeIterations}$${saltHex}$${hashHex}`,
    saltHex,
    algo
  }
}

export async function verifyPasswordWithUpgrade(
  password: string,
  storedHash: string,
  fallbackSaltHex: string,
  pepper?: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  const parsed = parseStoredHash(storedHash, fallbackSaltHex)
  if (!parsed) return { valid: false, needsUpgrade: false }
  if (parsed.iterations > MAX_WORKERS_PBKDF2_ITERATIONS) {
    return { valid: false, needsUpgrade: false }
  }

  const salt = hexToBytes(parsed.saltHex)
  const expected = hexToBytes(parsed.hashHex)
  if (!salt.length || !expected.length) return { valid: false, needsUpgrade: false }

  const usePepper = parsed.algo === HASH_ALGO_PEPPERED
  if (usePepper && !pepper) {
    return { valid: false, needsUpgrade: false }
  }

  const input = await applyPepper(password, usePepper ? pepper : undefined)
  const derived = await derivePbkdf2(input, salt, parsed.iterations, expected.length)
  const valid = timingSafeEqualBytes(derived, expected)

  const targetAlgo = pepper ? HASH_ALGO_PEPPERED : HASH_ALGO_LEGACY
  const needsUpgrade =
    valid &&
    (parsed.isLegacyFormat ||
      parsed.algo !== targetAlgo ||
      parsed.iterations < MAX_WORKERS_PBKDF2_ITERATIONS)

  return { valid, needsUpgrade }
}

export async function dummyVerifyPassword(password: string, pepper?: string): Promise<void> {
  const salt = hexToBytes(DUMMY_SALT_HEX)
  const expected = hexToBytes(DUMMY_HASH_HEX)
  const input = await applyPepper(password, pepper)
  const derived = await derivePbkdf2(input, salt, MAX_WORKERS_PBKDF2_ITERATIONS, expected.length)
  timingSafeEqualBytes(derived, expected)
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!
  }
  return diff === 0
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder()
  return timingSafeEqualBytes(enc.encode(a), enc.encode(b))
}
