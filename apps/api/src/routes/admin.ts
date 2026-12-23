import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'
import { adminUpdateRoleSchema, adminUpdateStatusSchema } from '@bytesbit/schemas'
import {
  isTrustedOrigin,
  resolveSessionUser,
  SESSION_COOKIE_NAME,
  setNoStoreHeaders,
  writeAudit
} from './auth'
import type { AppEnv } from '../types/hono'

export const adminRouter = new Hono<AppEnv>()

adminRouter.use('*', async (c, next) => {
  await next()
  setNoStoreHeaders(c.res.headers)
})

adminRouter.use('*', async (c, next) => {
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

  const token = getCookie(c, SESSION_COOKIE_NAME)
  const user = await resolveSessionUser(token, c.env?.SESSION_KV, c.env?.DB)
  if (!user) {
    return c.json({ ok: false, error: 'Authentication required.' }, 401)
  }
  if (user.role !== 'admin') {
    return c.json({ ok: false, error: 'Admin access required.' }, 403)
  }

  c.set('user', user)
  await next()
})

adminRouter.get('/users', async (c) => {
  const db = c.env?.DB
  if (!db) return c.json({ ok: false, error: 'Database unavailable.' }, 503)

  const { results } = await db
    .prepare(
      `SELECT id, username, display_name, role, is_active, session_version, hash_algo, created_at, updated_at
       FROM users
       ORDER BY created_at ASC`
    )
    .all<{
      id: string
      username: string
      display_name: string
      role: 'admin' | 'member'
      is_active: number
      session_version: number
      hash_algo: string
      created_at: string
      updated_at: string | null
    }>()

  return c.json({
    ok: true,
    users: results.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.display_name,
      role: u.role,
      isActive: u.is_active === 1,
      sessionVersion: u.session_version ?? 1,
      hashAlgo: u.hash_algo || 'pbkdf2-sha256',
      createdAt: u.created_at,
      updatedAt: u.updated_at
    }))
  })
})

adminRouter.patch('/users/:id/status', async (c) => {
  const db = c.env?.DB
  if (!db) return c.json({ ok: false, error: 'Database unavailable.' }, 503)

  const targetId = c.req.param('id')
  const caller = c.get('user')!
  let json: unknown
  try {
    json = await c.req.json()
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON body.' }, 400)
  }

  const parsed = adminUpdateStatusSchema.safeParse(json)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid status payload.' }, 400)
  }

  if (targetId === caller.id && !parsed.data.isActive) {
    return c.json({ ok: false, error: 'Admins cannot deactivate their own active account.' }, 400)
  }

  await db
    .prepare(
      `UPDATE users
       SET is_active = ?, session_version = session_version + 1, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(parsed.data.isActive ? 1 : 0, targetId)
    .run()

  const ip = c.req.header('cf-connecting-ip') || 'local'
  await writeAudit(
    db,
    caller.id,
    parsed.data.isActive ? 'admin_user_activate' : 'admin_user_deactivate',
    targetId,
    ip
  )

  return c.json({ ok: true })
})

adminRouter.patch('/users/:id/role', async (c) => {
  const db = c.env?.DB
  if (!db) return c.json({ ok: false, error: 'Database unavailable.' }, 503)

  const targetId = c.req.param('id')
  const caller = c.get('user')!
  let json: unknown
  try {
    json = await c.req.json()
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON body.' }, 400)
  }

  const parsed = adminUpdateRoleSchema.safeParse(json)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid role payload.' }, 400)
  }

  if (targetId === caller.id && parsed.data.role !== 'admin') {
    return c.json({ ok: false, error: 'Admins cannot demote themselves.' }, 400)
  }

  await db
    .prepare(
      `UPDATE users
       SET role = ?, session_version = session_version + 1, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(parsed.data.role, targetId)
    .run()

  const ip = c.req.header('cf-connecting-ip') || 'local'
  await writeAudit(db, caller.id, 'admin_role_change', `${targetId}:${parsed.data.role}`, ip)

  return c.json({ ok: true })
})

adminRouter.get('/sync/status', async (c) => {
  const db = c.env?.DB
  if (!db) return c.json({ ok: false, error: 'Database unavailable.' }, 503)

  const stateRow = await db
    .prepare('SELECT value FROM vault_state WHERE key = ?')
    .bind('active_snapshot_id')
    .first<{ value: string }>()
  const activeSnapshotId = stateRow?.value || ''

  const countRow = activeSnapshotId
    ? await db
        .prepare('SELECT COUNT(*) AS cnt FROM notes_meta WHERE snapshot_id = ?')
        .bind(activeSnapshotId)
        .first<{ cnt: number }>()
    : null

  const { results } = await db
    .prepare(
      `SELECT id, state, expected_count, uploaded_count, source, created_at, published_at
       FROM vault_snapshots
       ORDER BY created_at DESC
       LIMIT 20`
    )
    .all<{
      id: string
      state: 'staging' | 'active' | 'superseded' | 'failed'
      expected_count: number
      uploaded_count: number
      source: string
      created_at: string
      published_at: string | null
    }>()

  return c.json({
    ok: true,
    activeSnapshotId,
    activeNotes: countRow?.cnt ?? 0,
    snapshots: results.map((s) => ({
      id: s.id,
      state: s.state,
      expectedCount: s.expected_count,
      uploadedCount: s.uploaded_count,
      source: s.source,
      createdAt: s.created_at,
      publishedAt: s.published_at
    }))
  })
})

adminRouter.get('/audit', async (c) => {
  const db = c.env?.DB
  if (!db) return c.json({ ok: false, error: 'Database unavailable.' }, 503)

  const { results } = await db
    .prepare(
      `SELECT id, user_id, action, target, ip_hash, created_at
       FROM audit_logs
       ORDER BY created_at DESC
       LIMIT 100`
    )
    .all<{
      id: string
      user_id: string | null
      action: string
      target: string | null
      ip_hash: string | null
      created_at: string
    }>()

  return c.json({
    ok: true,
    logs: results.map((r) => ({
      id: r.id,
      userId: r.user_id,
      action: r.action,
      target: r.target,
      ipHash: r.ip_hash,
      createdAt: r.created_at
    }))
  })
})
