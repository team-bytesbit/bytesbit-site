import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import {
  dummyVerifyPassword,
  generateSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
  sha256Hex,
  verifyPasswordWithUpgrade
} from '@bytesbit/auth'
import { loginSchema, MAX_LOGIN_BODY_BYTES, revokeSessionsSchema } from '@bytesbit/schemas'
import type { AuthUser } from '@bytesbit/types'
import type { AppEnv, D1DatabaseLike } from '../types/hono'

export { SESSION_COOKIE_NAME }

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days
const RATE_LIMIT_IP_USER_MAX = 8
const RATE_LIMIT_USER_MAX = 20
const RATE_LIMIT_WINDOW_SECONDS = 60 * 10 // 10 minutes

const ALLOWED_ORIGINS = new Set([
  'https://bytesbit.tech',
  'https://www.bytesbit.tech',
  'https://admin.bytesbit.tech',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3001'
])

interface UserRow {
  id: string
  username: string
  display_name: string
  role: 'admin' | 'member'
  password_hash: string
  password_salt: string
  is_active: number
  session_version?: number
}

interface SessionPayload {
  userId: string
  sessionVersion: number
  expiresAt: number
}

export function setNoStoreHeaders(headers: Headers): void {
  headers.set('Cache-Control', 'private, no-store, max-age=0')
  headers.set('Pragma', 'no-cache')
  headers.set('Vary', 'Cookie')
}

export function isTrustedOrigin(originHeader: string | undefined, requestUrl: string): boolean {
  if (!originHeader) return true
  if (ALLOWED_ORIGINS.has(originHeader)) return true
  try {
    return new URL(originHeader).origin === new URL(requestUrl).origin
  } catch {
    return false
  }
}

export async function writeAudit(
  db: D1DatabaseLike,
  userId: string | null,
  action: string,
  target: string | null,
  ip: string
): Promise<void> {
  const ipHash = await sha256Hex(ip)
  await db
    .prepare('INSERT INTO audit_logs (id, user_id, action, target, ip_hash) VALUES (?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), userId, action, target, ipHash.slice(0, 16))
    .run()
}

export async function resolveSessionUser(
  token: string | undefined,
  kv: AppEnv['Bindings']['SESSION_KV'],
  db: AppEnv['Bindings']['DB']
): Promise<AuthUser | null> {
  if (!token || !kv || !db) return null
  const tokenHash = await sha256Hex(token)
  const raw = await kv.get(`session:${tokenHash}`)
  if (!raw) return null

  let parsed: SessionPayload
  try {
    parsed = JSON.parse(raw) as SessionPayload
  } catch {
    await kv.delete(`session:${tokenHash}`)
    return null
  }

  if (!parsed.userId || !parsed.expiresAt || Date.now() > parsed.expiresAt) {
    await kv.delete(`session:${tokenHash}`)
    return null
  }

  const user = await db
    .prepare(
      'SELECT id, username, display_name, role, is_active, session_version FROM users WHERE id = ?'
    )
    .bind(parsed.userId)
    .first<{
      id: string
      username: string
      display_name: string
      role: 'admin' | 'member'
      is_active: number
      session_version?: number
    }>()

  const liveVersion = user?.session_version ?? 1
  if (!user || user.is_active !== 1 || liveVersion !== (parsed.sessionVersion ?? 1)) {
    await kv.delete(`session:${tokenHash}`)
    return null
  }

  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    role: user.role
  }
}

export const authRouter = new Hono<AppEnv>()

authRouter.use('*', async (c, next) => {
  await next()
  setNoStoreHeaders(c.res.headers)
})

authRouter.use('*', async (c, next) => {
  if (
    c.req.method === 'POST' ||
    c.req.method === 'PUT' ||
    c.req.method === 'PATCH' ||
    c.req.method === 'DELETE'
  ) {
    if (!isTrustedOrigin(c.req.header('origin'), c.req.url)) {
      return c.json({ ok: false, error: 'Cross-site request blocked.' }, 403)
    }
  }
  await next()
})

authRouter.post('/login', async (c) => {
  const db = c.env?.DB
  const kv = c.env?.SESSION_KV
  const pepper = c.env?.PASSWORD_PEPPER
  if (!db || !kv) {
    return c.json({ ok: false, error: 'Authentication service is temporarily unavailable.' }, 503)
  }

  const contentLength = Number.parseInt(c.req.header('content-length') || '0', 10)
  if (contentLength > MAX_LOGIN_BODY_BYTES) {
    return c.json({ ok: false, error: 'Request payload too large.' }, 413)
  }

  let rawBody: string
  try {
    rawBody = await c.req.text()
    if (rawBody.length > MAX_LOGIN_BODY_BYTES) {
      return c.json({ ok: false, error: 'Request payload too large.' }, 413)
    }
  } catch {
    return c.json({ ok: false, error: 'Invalid request body.' }, 400)
  }

  let json: unknown
  try {
    json = JSON.parse(rawBody)
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON request body.' }, 400)
  }

  const parsed = loginSchema.safeParse(json)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid username or password format.' }, 400)
  }

  const { username, password } = parsed.data
  const ip = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'local'

  const ipUserKey = `ratelimit:login:ipuser:${await sha256Hex(`${ip}:${username}`)}`
  const userKey = `ratelimit:login:user:${await sha256Hex(username)}`

  const [ipUserAttemptsRaw, userAttemptsRaw] = await Promise.all([
    kv.get(ipUserKey),
    kv.get(userKey)
  ])
  const ipUserAttempts = ipUserAttemptsRaw ? Number.parseInt(ipUserAttemptsRaw, 10) : 0
  const userAttempts = userAttemptsRaw ? Number.parseInt(userAttemptsRaw, 10) : 0

  if (ipUserAttempts >= RATE_LIMIT_IP_USER_MAX || userAttempts >= RATE_LIMIT_USER_MAX) {
    await writeAudit(db, null, 'login_rate_limited', username, ip)
    return c.json(
      { ok: false, error: 'Too many login attempts. Please wait 10 minutes before retrying.' },
      429
    )
  }

  const user = await db
    .prepare(
      `SELECT id, username, display_name, role, password_hash, password_salt, is_active, session_version
       FROM users WHERE username = ?`
    )
    .bind(username)
    .first<UserRow>()

  let valid = false
  let needsUpgrade = false

  if (user && user.is_active === 1) {
    const check = await verifyPasswordWithUpgrade(
      password,
      user.password_hash,
      user.password_salt,
      pepper
    )
    valid = check.valid
    needsUpgrade = check.needsUpgrade
  } else {
    await dummyVerifyPassword(password, pepper)
  }

  if (!valid || !user) {
    await Promise.all([
      kv.put(ipUserKey, String(ipUserAttempts + 1), { expirationTtl: RATE_LIMIT_WINDOW_SECONDS }),
      kv.put(userKey, String(userAttempts + 1), { expirationTtl: RATE_LIMIT_WINDOW_SECONDS }),
      writeAudit(db, user?.id ?? null, 'login_fail', username, ip)
    ])
    return c.json({ ok: false, error: 'Invalid credentials.' }, 401)
  }

  if (needsUpgrade) {
    try {
      const upgraded = await hashPassword(password, pepper)
      await db
        .prepare(
          `UPDATE users
           SET password_hash = ?, password_salt = ?, hash_algo = ?, updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(upgraded.storedHash, upgraded.saltHex, upgraded.algo, user.id)
        .run()
    } catch (err) {
      console.error('[auth] password upgrade skipped:', err)
    }
  }

  await Promise.all([kv.delete(ipUserKey), kv.delete(userKey)])

  const sessionToken = generateSessionToken()
  const tokenHash = await sha256Hex(sessionToken)
  const sessionVersion = user.session_version ?? 1
  const authUser: AuthUser = {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    role: user.role
  }

  const sessionPayload: SessionPayload = {
    userId: user.id,
    sessionVersion,
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000
  }

  await Promise.all([
    kv.put(`session:${tokenHash}`, JSON.stringify(sessionPayload), {
      expirationTtl: SESSION_TTL_SECONDS
    }),
    writeAudit(db, user.id, 'login_success', user.username, ip)
  ])

  const forwardedProto = c.req.header('x-forwarded-proto')
  const isHttps = c.req.url.startsWith('https://') || forwardedProto === 'https'
  setCookie(c, SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS
  })

  return c.json({ ok: true, user: authUser })
})

authRouter.post('/logout', async (c) => {
  const token = getCookie(c, SESSION_COOKIE_NAME)
  const kv = c.env?.SESSION_KV
  const db = c.env?.DB

  if (token && kv) {
    const user = await resolveSessionUser(token, kv, db)
    const tokenHash = await sha256Hex(token)
    await kv.delete(`session:${tokenHash}`)
    if (db && user) {
      const ip = c.req.header('cf-connecting-ip') || 'local'
      await writeAudit(db, user.id, 'logout', user.username, ip)
    }
  }

  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' })
  return c.json({ ok: true })
})

authRouter.post('/revoke-all', async (c) => {
  const db = c.env?.DB
  const kv = c.env?.SESSION_KV
  const token = getCookie(c, SESSION_COOKIE_NAME)
  const caller = await resolveSessionUser(token, kv, db)

  if (!caller || !db) {
    return c.json({ ok: false, error: 'Authentication required.' }, 401)
  }

  let json: unknown
  try {
    const raw = await c.req.text()
    json = raw ? JSON.parse(raw) : {}
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON request body.' }, 400)
  }

  const parsed = revokeSessionsSchema.safeParse(json)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid userId.' }, 400)
  }

  const targetUserId = parsed.data.userId || caller.id
  if (targetUserId !== caller.id && caller.role !== 'admin') {
    return c.json({ ok: false, error: 'Admin access required to revoke other users.' }, 403)
  }

  await db
    .prepare(
      `UPDATE users
       SET session_version = session_version + 1, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(targetUserId)
    .run()

  const ip = c.req.header('cf-connecting-ip') || 'local'
  await writeAudit(db, caller.id, 'session_revoke_all', targetUserId, ip)

  if (targetUserId === caller.id) {
    deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' })
  }

  return c.json({ ok: true, revokedUserId: targetUserId })
})

authRouter.get('/me', async (c) => {
  const token = getCookie(c, SESSION_COOKIE_NAME)
  const user = await resolveSessionUser(token, c.env?.SESSION_KV, c.env?.DB)
  if (!user) {
    return c.json({ ok: false, error: 'Not authenticated' }, 401)
  }
  return c.json({ ok: true, user })
})
