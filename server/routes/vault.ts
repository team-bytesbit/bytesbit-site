import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'
import { SESSION_COOKIE_NAME, resolveSessionUser } from './auth'
import { sha256Hex, timingSafeEqualString } from '../utils/crypto'
import type { AppEnv } from '../types/hono'
import type { VaultNote, VaultSection } from '~~/shared/types'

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

interface SyncNoteInput extends VaultNote {
  r2Key: string
  sortOrder: number
  excerpt: string
}

export const vaultRouter = new Hono<AppEnv>()

/**
 * Sync endpoint protected by a timing-safe Bearer token (`VAULT_SYNC_TOKEN`).
 * Used exclusively by `scripts/push-vault.mjs` or GitHub Actions to update private D1 + R2 storage.
 */
vaultRouter.post('/sync', async (c) => {
  const expectedToken = c.env?.VAULT_SYNC_TOKEN
  const db = c.env?.DB
  const bucket = c.env?.VAULT_BUCKET

  if (!expectedToken || !db || !bucket) {
    return c.json(
      { ok: false, error: 'Sync bindings (VAULT_SYNC_TOKEN, D1, R2) are not configured.' },
      503
    )
  }

  const authHeader = c.req.header('authorization') || ''
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!provided || !timingSafeEqualString(provided, expectedToken)) {
    return c.json({ ok: false, error: 'Unauthorized sync request.' }, 401)
  }

  let body: { notes?: SyncNoteInput[] }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON payload.' }, 400)
  }

  const notes = Array.isArray(body.notes) ? body.notes : []
  if (!notes.length) {
    return c.json({ ok: false, error: 'No notes provided.' }, 400)
  }

  const statements = []
  for (const note of notes) {
    if (!note.slug || !note.r2Key || !note.title) continue
    await bucket.put(note.r2Key, JSON.stringify(note), {
      httpMetadata: { contentType: 'application/json; charset=utf-8' }
    })

    statements.push(
      db
        .prepare(
          `INSERT INTO notes_meta (
            slug, r2_key, title, section_key, section_title, section_title_bn,
            tags_json, excerpt, reading_minutes, word_count, rel_path, sort_order, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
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
            updated_at = datetime('now')`
        )
        .bind(
          note.slug,
          note.r2Key,
          note.title,
          note.sectionKey,
          note.sectionTitle,
          note.sectionTitleBn,
          JSON.stringify(note.tags || []),
          note.excerpt || '',
          note.readingMinutes || 1,
          note.wordCount || 0,
          note.relPath || '',
          note.sortOrder ?? 99
        )
    )
  }

  if (statements.length) {
    await db.batch(statements)
  }

  const ip = c.req.header('cf-connecting-ip') || 'ci'
  const ipHash = await sha256Hex(ip)
  await db
    .prepare(
      'INSERT INTO audit_logs (id, user_id, action, target, ip_hash) VALUES (?, NULL, ?, ?, ?)'
    )
    .bind(crypto.randomUUID(), 'vault_sync', `${statements.length} notes`, ipHash.slice(0, 16))
    .run()

  return c.json({ ok: true, synced: statements.length })
})

/**
 * All remaining `/api/vault/*` routes REQUIRE an authenticated KV session cookie.
 */
vaultRouter.use('*', async (c, next) => {
  if (c.req.path.endsWith('/sync')) return next()

  const token = getCookie(c, SESSION_COOKIE_NAME)
  const user = await resolveSessionUser(token, c.env?.SESSION_KV)
  if (!user) {
    return c.json({ ok: false, error: 'Authentication required to access private vault.' }, 401)
  }

  c.set('user', user)
  await next()
})

vaultRouter.get('/index', async (c) => {
  const db = c.env?.DB
  if (!db) {
    return c.json({ ok: false, error: 'D1 database binding is not configured.' }, 503)
  }

  const { results } = await db
    .prepare(
      `SELECT slug, r2_key, title, section_key, section_title, section_title_bn,
              tags_json, excerpt, reading_minutes, word_count, sort_order, updated_at
       FROM notes_meta
       ORDER BY sort_order ASC, slug ASC`
    )
    .all<NoteMetaRow>()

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
    return c.json({ ok: false, error: 'D1 database binding is not configured.' }, 503)
  }

  const q = (c.req.query('q') || '').trim().toLowerCase()
  if (!q) {
    return c.json({ ok: true, results: [] })
  }

  const pattern = `%${q}%`
  const { results } = await db
    .prepare(
      `SELECT slug, title, section_title_bn, tags_json, excerpt, reading_minutes
       FROM notes_meta
       WHERE lower(title) LIKE ? OR lower(excerpt) LIKE ? OR lower(tags_json) LIKE ? OR lower(section_title) LIKE ?
       ORDER BY sort_order ASC, title ASC
       LIMIT 25`
    )
    .bind(pattern, pattern, pattern, pattern)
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
    return c.json({ ok: false, error: 'D1 / R2 bindings are not configured.' }, 503)
  }

  const prefix = '/api/vault/notes/'
  const rawSlug = c.req.path.startsWith(prefix) ? c.req.path.slice(prefix.length) : ''
  const slug = decodeURIComponent(rawSlug).replace(/^\/+|\/+$/g, '')

  if (!slug || slug.includes('..')) {
    return c.json({ ok: false, error: 'Invalid note slug.' }, 400)
  }

  const meta = await db
    .prepare('SELECT r2_key FROM notes_meta WHERE slug = ?')
    .bind(slug)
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
    const ipHash = await sha256Hex(ip)
    await db
      .prepare(
        'INSERT INTO audit_logs (id, user_id, action, target, ip_hash) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(crypto.randomUUID(), user.id, 'vault_read', slug, ipHash.slice(0, 16))
      .run()
  }

  const note = await obj.json<VaultNote>()
  return c.json({ ok: true, note }, 200, {
    'Cache-Control': 'private, no-store, max-age=0'
  })
})

vaultRouter.get('/audit', async (c) => {
  const user = c.get('user')
  if (!user || user.role !== 'admin') {
    return c.json({ ok: false, error: 'Admin access required.' }, 403)
  }

  const db = c.env?.DB
  if (!db) {
    return c.json({ ok: false, error: 'D1 database binding is not configured.' }, 503)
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
