import { Hono } from 'hono'
import type { CtfEnv } from '../types/env'

export const challengesRouter = new Hono<CtfEnv>()

/**
 * Returns published challenges for a competition.
 * SECURITY INVARIANT: Explicitly select public columns only — NEVER select or return `flag_hash`.
 */
challengesRouter.get('/:slug/challenges', async (c) => {
  const db = c.env?.CTF_DB
  if (!db) {
    return c.json({ ok: true, challenges: [] })
  }

  const slug = c.req.param('slug')
  const comp = await db
    .prepare("SELECT id FROM competitions WHERE slug = ? AND status != 'draft'")
    .bind(slug)
    .first<{ id: string }>()

  if (!comp) {
    return c.json({ ok: false, error: 'Competition not found.' }, 404)
  }

  const { results } = await db
    .prepare(
      `SELECT id, slug, title, category, difficulty, points, description_md
       FROM challenges
       WHERE competition_id = ? AND is_published = 1
       ORDER BY category ASC, points ASC`
    )
    .bind(comp.id)
    .all()

  return c.json({ ok: true, challenges: results })
})
