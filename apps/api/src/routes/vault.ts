import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'
import { timingSafeEqualString } from '@bytesbit/auth'
import { sanitizeVaultHtml } from '@bytesbit/markdown'
import {
  isSafeSlug,
  MAX_SYNC_BODY_BYTES,
  searchQuerySchema,
  syncChunkSchema,
  syncPublishSchema,
  syncStartSchema
} from '@bytesbit/schemas'
import type { VaultNote, VaultSection } from '@bytesbit/types'
import {
  isTrustedOrigin,
  resolveSessionUser,
  SESSION_COOKIE_NAME,
  setNoStoreHeaders,
  writeAudit
} from './auth'
import type { AppEnv, D1DatabaseLike } from '../types/hono'

interface NoteMetaRow {
  slug: string
  r2_key: string
  title: string
  section_key: string
  section_title: string
  section_title_bn: string
  tags_json: string
  excerpt: string
  reading_minutes: number
  word_count: number
  sort_order: number
  updated_at: string
}

function isSyncRoute(path: string): boolean {
  return (
    path === '/api/vault/sync/start' ||
    path === '/api/vault/sync/chunk' ||
    path === '/api/vault/sync/publish'
  )
}

function verifySyncBearer(authHeader: string, expectedToken: string | undefined): boolean {
  if (!expectedToken) return false
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!provided) return false
  return timingSafeEqualString(provided, expectedToken)
}

async function getActiveSnapshotId(db: D1DatabaseLike): Promise<string> {
  const row = await db
    .prepare('SELECT value FROM vault_state WHERE key = ?')
    .bind('active_snapshot_id')
    .first<{ value: string }>()
  return row?.value || ''
}

async function parseBoundedJson(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  const cl = Number.parseInt(req.headers.get('content-length') || '0', 10)
  if (cl > maxBytes) {
    return { ok: false, status: 413, error: 'Payload exceeds maximum allowed size.' }
  }
  let raw: string
  try {
    raw = await req.text()
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' }
  }
  if (raw.length > maxBytes) {
    return { ok: false, status: 413, error: 'Payload exceeds maximum allowed size.' }
  }
  try {
    return { ok: true, data: JSON.parse(raw) }
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON payload.' }
  }
}

export const vaultRouter = new Hono<AppEnv>()

vaultRouter.use('*', async (c, next) => {
  await next()
  setNoStoreHeaders(c.res.headers)
})

vaultRouter.post('/sync/start', async (c) => {
  const db = c.env?.DB
  if (!db || !c.env?.VAULT_BUCKET || !c.env?.VAULT_SYNC_TOKEN) {
    return c.json({ ok: false, error: 'Vault sync bindings are not configured.' }, 503)
  }
  if (!verifySyncBearer(c.req.header('authorization') || '', c.env.VAULT_SYNC_TOKEN)) {
    return c.json({ ok: false, error: 'Unauthorized sync request.' }, 401)
  }

  const bodyRes = await parseBoundedJson(c.req.raw, 8 * 1024)
  if (!bodyRes.ok) return c.json({ ok: false, error: bodyRes.error }, bodyRes.status)

  const parsed = syncStartSchema.safeParse(bodyRes.data)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid sync start payload.' }, 400)
  }

  const snapshotId = `snap_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`
  await db
    .prepare(
      `INSERT INTO vault_snapshots (id, state, expected_count, uploaded_count, source, manifest_hash)
       VALUES (?, 'staging', ?, 0, ?, ?)`
    )
    .bind(
      snapshotId,
      parsed.data.expectedCount,
      parsed.data.source,
      parsed.data.manifestHash || null
    )
    .run()

  return c.json({ ok: true, snapshotId, expectedCount: parsed.data.expectedCount })
})

vaultRouter.post('/sync/chunk', async (c) => {
  const db = c.env?.DB
  const bucket = c.env?.VAULT_BUCKET
  if (!db || !bucket || !c.env?.VAULT_SYNC_TOKEN) {
    return c.json({ ok: false, error: 'Vault sync bindings are not configured.' }, 503)
  }
  if (!verifySyncBearer(c.req.header('authorization') || '', c.env.VAULT_SYNC_TOKEN)) {
    return c.json({ ok: false, error: 'Unauthorized sync request.' }, 401)
  }

  const bodyRes = await parseBoundedJson(c.req.raw, MAX_SYNC_BODY_BYTES)
  if (!bodyRes.ok) return c.json({ ok: false, error: bodyRes.error }, bodyRes.status)

  const parsed = syncChunkSchema.safeParse(bodyRes.data)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid sync chunk payload.' }, 400)
  }

  const { snapshotId, notes } = parsed.data
  const snapshot = await db
    .prepare('SELECT id, state FROM vault_snapshots WHERE id = ?')
    .bind(snapshotId)
    .first<{ id: string; state: string }>()

  if (!snapshot || snapshot.state !== 'staging') {
    return c.json({ ok: false, error: 'Snapshot is missing or no longer in staging state.' }, 409)
  }

  const statements = []
  for (const note of notes) {
    const sanitizedHtml = sanitizeVaultHtml(note.html)
    const serverR2Key = `snapshots/${snapshotId}/notes/${note.slug}.json`
    const storedNote: VaultNote = {
      slug: note.slug,
      title: note.title,
      sectionKey: note.sectionKey,
      sectionTitle: note.sectionTitle,
      sectionTitleBn: note.sectionTitleBn,
      tags: note.tags,
      readingMinutes: note.readingMinutes,
      wordCount: note.wordCount,
      relPath: note.relPath,
      toc: note.toc,
      html: sanitizedHtml,
      prev: note.prev,
      next: note.next
    }

    await bucket.put(serverR2Key, JSON.stringify(storedNote), {
      httpMetadata: { contentType: 'application/json; charset=utf-8' }
    })

    statements.push(
      db
        .prepare(
          `INSERT INTO notes_meta (
            slug, r2_key, title, section_key, section_title, section_title_bn,
            tags_json, excerpt, reading_minutes, word_count, rel_path, sort_order, snapshot_id, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(slug) DO UPDATE SET
            r2_key = excluded.r2_key,
            title = excluded.title,
            section_key = excluded.section_key,
            section_title = excluded.section_title,
            section_title_bn = excluded.section_title_bn,
            tags_json = excluded.tags_json,
            excerpt = excluded.excerpt,
            reading_minutes = excluded.reading_minutes,
            word_count = excluded.word_count,
            rel_path = excluded.rel_path,
            sort_order = excluded.sort_order,
            snapshot_id = excluded.snapshot_id,
            updated_at = datetime('now')`
        )
        .bind(
          note.slug,
          serverR2Key,
          note.title,
          note.sectionKey,
          note.sectionTitle,
          note.sectionTitleBn,
          JSON.stringify(note.tags),
          note.excerpt,
          note.readingMinutes,
          note.wordCount,
          note.relPath,
          note.sortOrder,
          snapshotId
        )
    )
  }

  statements.push(
    db
      .prepare('UPDATE vault_snapshots SET uploaded_count = uploaded_count + ? WHERE id = ?')
      .bind(notes.length, snapshotId)
  )

  await db.batch(statements)
  return c.json({ ok: true, snapshotId, uploaded: notes.length })
})

vaultRouter.post('/sync/publish', async (c) => {
  const db = c.env?.DB
  const bucket = c.env?.VAULT_BUCKET
  if (!db || !bucket || !c.env?.VAULT_SYNC_TOKEN) {
    return c.json({ ok: false, error: 'Vault sync bindings are not configured.' }, 503)
  }
  if (!verifySyncBearer(c.req.header('authorization') || '', c.env.VAULT_SYNC_TOKEN)) {
    return c.json({ ok: false, error: 'Unauthorized sync request.' }, 401)
  }

  const bodyRes = await parseBoundedJson(c.req.raw, 4 * 1024)
  if (!bodyRes.ok) return c.json({ ok: false, error: bodyRes.error }, bodyRes.status)

  const parsed = syncPublishSchema.safeParse(bodyRes.data)
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid snapshot publish payload.' }, 400)
  }

  const { snapshotId } = parsed.data
  const snapshot = await db
    .prepare('SELECT id, state, expected_count, uploaded_count FROM vault_snapshots WHERE id = ?')
    .bind(snapshotId)
    .first<{ id: string; state: string; expected_count: number; uploaded_count: number }>()

  if (!snapshot || snapshot.state !== 'staging') {
    return c.json({ ok: false, error: 'Snapshot not found or not in staging state.' }, 404)
  }

  const countRow = await db
    .prepare('SELECT COUNT(*) AS cnt FROM notes_meta WHERE snapshot_id = ?')
    .bind(snapshotId)
    .first<{ cnt: number }>()
  const stagedCount = countRow?.cnt ?? 0

  if (stagedCount !== snapshot.expected_count) {
    await db
      .prepare("UPDATE vault_snapshots SET state = 'failed' WHERE id = ?")
      .bind(snapshotId)
      .run()
    return c.json(
      {
        ok: false,
        error: `Snapshot incomplete: expected ${snapshot.expected_count} notes, found ${stagedCount}. Previous snapshot preserved.`
      },
      409
    )
  }

  const { results: obsoleteRows } = await db
    .prepare('SELECT slug, r2_key FROM notes_meta WHERE snapshot_id IS NULL OR snapshot_id != ?')
    .bind(snapshotId)
    .all<{ slug: string; r2_key: string }>()

  await db.batch([
    db.prepare("UPDATE vault_snapshots SET state = 'superseded' WHERE state = 'active'"),
    db
      .prepare(
        "UPDATE vault_snapshots SET state = 'active', published_at = datetime('now') WHERE id = ?"
      )
      .bind(snapshotId),
    db
      .prepare(
        `INSERT INTO vault_state (key, value, updated_at)
         VALUES ('active_snapshot_id', ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
      )
      .bind(snapshotId),
    db
      .prepare('DELETE FROM notes_meta WHERE snapshot_id IS NULL OR snapshot_id != ?')
      .bind(snapshotId)
  ])

  if (obsoleteRows.length) {
    const keys = obsoleteRows.map((r) => r.r2_key).filter(Boolean)
    if (keys.length) {
      await bucket.delete(keys)
    }
  }

  const ip = c.req.header('cf-connecting-ip') || 'ci'
  await writeAudit(
    db,
    null,
    'vault_sync_publish',
    `${snapshotId} (active=${stagedCount}, deleted=${obsoleteRows.length})`,
    ip
  )

  return c.json({
    ok: true,
    snapshotId,
    activeNotes: stagedCount,
    deletedNotes: obsoleteRows.length
  })
})

vaultRouter.use('*', async (c, next) => {
  if (isSyncRoute(c.req.path)) return next()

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
    return c.json({ ok: false, error: 'Authentication required to access private vault.' }, 401)
  }

  c.set('user', user)
  await next()
})

vaultRouter.get('/index', async (c) => {
  const db = c.env?.DB
  if (!db) {
    return c.json({ ok: false, error: 'Vault storage is unavailable.' }, 503)
  }

  const activeSnapshot = await getActiveSnapshotId(db)
  const { results } = activeSnapshot
    ? await db
        .prepare(
          `SELECT slug, r2_key, title, section_key, section_title, section_title_bn,
                  tags_json, excerpt, reading_minutes, word_count, sort_order, updated_at
           FROM notes_meta
           WHERE snapshot_id = ?
           ORDER BY sort_order ASC, slug ASC`
        )
        .bind(activeSnapshot)
        .all<NoteMetaRow>()
    : { results: [] as NoteMetaRow[] }

  const sectionsMap = new Map<string, VaultSection>()
  for (const row of results) {
    let tags: string[]
    try {
      tags = JSON.parse(row.tags_json) as string[]
    } catch {
      tags = []
    }

    if (!sectionsMap.has(row.section_key)) {
      sectionsMap.set(row.section_key, {
        key: row.section_key,
        order: row.sort_order,
        title: row.section_title,
        titleBn: row.section_title_bn,
        items: []
      })
    }

    sectionsMap.get(row.section_key)!.items.push({
      slug: row.slug,
      title: row.title,
      tags,
      excerpt: row.excerpt,
      readingMinutes: row.reading_minutes,
      updatedAt: row.updated_at
    })
  }

  const sections = [...sectionsMap.values()].sort((a, b) => a.order - b.order)

  return c.json({
    ok: true,
    totalNotes: results.length,
    sections
  })
})

vaultRouter.get('/search', async (c) => {
  const db = c.env?.DB
  if (!db) {
    return c.json({ ok: false, error: 'Vault storage is unavailable.' }, 503)
  }

  const parsedQ = searchQuerySchema.safeParse(c.req.query('q') || '')
  if (!parsedQ.success) {
    return c.json({ ok: false, error: 'Search query is too long.' }, 400)
  }

  const q = parsedQ.data.toLowerCase()
  if (!q) {
    return c.json({ ok: true, results: [] })
  }

  const activeSnapshot = await getActiveSnapshotId(db)
  if (!activeSnapshot) {
    return c.json({ ok: true, results: [] })
  }

  const pattern = `%${q}%`
  const { results } = await db
    .prepare(
      `SELECT slug, title, section_title_bn, tags_json, excerpt, reading_minutes
       FROM notes_meta
       WHERE snapshot_id = ?
         AND (lower(title) LIKE ? OR lower(excerpt) LIKE ? OR lower(tags_json) LIKE ? OR lower(section_title) LIKE ?)
       ORDER BY sort_order ASC, title ASC
       LIMIT 25`
    )
    .bind(activeSnapshot, pattern, pattern, pattern, pattern)
    .all<{
      slug: string
      title: string
      section_title_bn: string
      tags_json: string
      excerpt: string
      reading_minutes: number
    }>()

  return c.json({
    ok: true,
    results: results.map((r) => ({
      slug: r.slug,
      title: r.title,
      section: r.section_title_bn,
      excerpt: r.excerpt,
      readingMinutes: r.reading_minutes
    }))
  })
})

vaultRouter.get('/notes/*', async (c) => {
  const db = c.env?.DB
  const bucket = c.env?.VAULT_BUCKET
  if (!db || !bucket) {
    return c.json({ ok: false, error: 'Vault storage is unavailable.' }, 503)
  }

  const prefix = '/api/vault/notes/'
  const rawSlug = c.req.path.startsWith(prefix) ? c.req.path.slice(prefix.length) : ''
  let slug: string
  try {
    slug = decodeURIComponent(rawSlug).replace(/^\/+|\/+$/g, '')
  } catch {
    return c.json({ ok: false, error: 'Invalid note slug encoding.' }, 400)
  }

  if (!isSafeSlug(slug)) {
    return c.json({ ok: false, error: 'Invalid note slug.' }, 400)
  }

  const activeSnapshot = await getActiveSnapshotId(db)
  if (!activeSnapshot) {
    return c.json({ ok: false, error: 'Note not found.' }, 404)
  }

  const meta = await db
    .prepare('SELECT r2_key FROM notes_meta WHERE slug = ? AND snapshot_id = ?')
    .bind(slug, activeSnapshot)
    .first<{ r2_key: string }>()

  if (!meta) {
    return c.json({ ok: false, error: 'Note not found.' }, 404)
  }

  const obj = await bucket.get(meta.r2_key)
  if (!obj) {
    return c.json({ ok: false, error: 'Note object missing from R2 storage.' }, 404)
  }

  const user = c.get('user')
  if (user) {
    const ip = c.req.header('cf-connecting-ip') || 'local'
    await writeAudit(db, user.id, 'vault_read', slug, ip)
  }

  const note = await obj.json<VaultNote>()
  note.html = sanitizeVaultHtml(note.html)

  return c.json({ ok: true, note })
})

vaultRouter.get('/audit', async (c) => {
  const user = c.get('user')
  if (!user || user.role !== 'admin') {
    return c.json({ ok: false, error: 'Admin access required.' }, 403)
  }

  const db = c.env?.DB
  if (!db) {
    return c.json({ ok: false, error: 'Vault storage is unavailable.' }, 503)
  }

  const { results } = await db
    .prepare(
      `SELECT id, user_id, action, target, ip_hash, created_at
       FROM audit_logs
       ORDER BY created_at DESC
       LIMIT 50`
    )
    .all()

  return c.json({ ok: true, logs: results })
})
