import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { sha256Hex, generateSessionToken, verifyPassword } from '../utils/crypto'
import type { AppEnv, D1DatabaseLike } from '../types/hono'
import type { AuthUser } from '~~/shared/types'

export const SESSION_COOKIE_NAME = 'bb_vault_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days
const RATE_LIMIT_MAX_ATTEMPTS = 8
const RATE_LIMIT_WINDOW_SECONDS = 60 * 10 // 10 minutes

interface UserRow {
  id: string
  username: string
  display_name: string
  role: 'admin' | 'member'
  password_hash: string
  password_salt: string
  is_active: number
}

async function writeAudit(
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
  kv: AppEnv['Bindings']['SESSION_KV']
): Promise<AuthUser | null> {
  if (!token || !kv) return null
  const tokenHash = await sha256Hex(token)
  const raw = await kv.get(`session:${tokenHash}`)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AuthUser & { expiresAt: number }
    if (!parsed.expiresAt || Date.now() > parsed.expiresAt) {
      await kv.delete(`session:${tokenHash}`)
      return null
    }
    return {
      id: parsed.id,
      username: parsed.username,
      displayName: parsed.displayName,
      role: parsed.role
    }
  } catch {
    return null
  }
}

export const authRouter = new Hono<AppEnv>()

authRouter.post('/login', async (c) => {
  const db = c.env?.DB
  const kv = c.env?.SESSION_KV
  if (!db || !kv) {
    return c.json(
      {
        ok: false,
        error: 'Vault storage bindings (D1 / KV) are not configured in this environment.'
      },
      503
    )
  }

  let body: { username?: string; password?: string }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON request body.' }, 400)
  }

  const username = (body.username || '').trim().toLowerCase()
  const password = body.password || ''

  if (!username || !password) {
    return c.json({ ok: false, error: 'Username and password are required.' }, 400)
  }

  const ip = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'local'
  const rateKey = `ratelimit:login:${await sha256Hex(`${ip}:${username}`)}`
  const currentAttemptsRaw = await kv.get(rateKey)
  const attempts = currentAttemptsRaw ? Number.parseInt(currentAttemptsRaw, 10) : 0

  if (attempts >= RATE_LIMIT_MAX_ATTEMPTS) {
    return c.json(
      { ok: false, error: 'Too many login attempts. Please wait 10 minutes before retrying.' },
      429
    )
  }

  const user = await db
    .prepare(
      'SELECT id, username, display_name, role, password_hash, password_salt, is_active FROM users WHERE username = ?'
    )
    .bind(username)
    .first<UserRow>()

  const valid =
    user && user.is_active === 1
      ? await verifyPassword(password, user.password_hash, user.password_salt)
      : false

  if (!valid || !user) {
    await kv.put(rateKey, String(attempts + 1), { expirationTtl: RATE_LIMIT_WINDOW_SECONDS })
    await writeAudit(db, user?.id ?? null, 'login_fail', username, ip)
    return c.json({ ok: false, error: 'Invalid credentials.' }, 401)
  }

  // Clear rate limit on successful login
  await kv.delete(rateKey)

  const sessionToken = generateSessionToken()
  const tokenHash = await sha256Hex(sessionToken)
  const authUser: AuthUser = {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    role: user.role
  }

  await kv.put(
    `session:${tokenHash}`,
    JSON.stringify({
      ...authUser,
      expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000
    }),
    { expirationTtl: SESSION_TTL_SECONDS }
  )

  await writeAudit(db, user.id, 'login_success', user.username, ip)

  const isHttps = c.req.url.startsWith('https://')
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
    const user = await resolveSessionUser(token, kv)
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

authRouter.get('/me', async (c) => {
  const token = getCookie(c, SESSION_COOKIE_NAME)
  const user = await resolveSessionUser(token, c.env?.SESSION_KV)
  if (!user) {
    return c.json({ ok: false, error: 'Not authenticated' }, 401)
  }
  return c.json({ ok: true, user })
})
