import { Hono } from 'hono'
import type { CtfEnv } from '../types/env'

export const competitionsRouter = new Hono<CtfEnv>()

competitionsRouter.get('/', async (c) => {
  const db = c.env?.CTF_DB
  if (!db) {
    return c.json({ ok: true, competitions: [] })
  }

  const { results } = await db
    .prepare(
      `SELECT id, slug, title, description, format, status, starts_at, ends_at
       FROM competitions
       WHERE status != 'draft'
       ORDER BY starts_at DESC`
    )
    .all()

  return c.json({ ok: true, competitions: results })
})

competitionsRouter.get('/:slug', async (c) => {
  const db = c.env?.CTF_DB
  const slug = c.req.param('slug')
  if (!db) {
    return c.json({ ok: false, error: 'Competition database is not configured yet.' }, 503)
  }

  const competition = await db
    .prepare(
      `SELECT id, slug, title, description, format, status, starts_at, ends_at
       FROM competitions
       WHERE slug = ? AND status != 'draft'`
    )
    .bind(slug)
    .first()

  if (!competition) {
    return c.json({ ok: false, error: 'Competition not found.' }, 404)
  }

  return c.json({ ok: true, competition })
})
