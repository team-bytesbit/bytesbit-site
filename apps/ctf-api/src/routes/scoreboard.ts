import { Hono } from 'hono'
import type { CtfEnv } from '../types/env'

export const scoreboardRouter = new Hono<CtfEnv>()

scoreboardRouter.get('/:slug/scoreboard', async (c) => {
  const db = c.env?.CTF_DB
  if (!db) {
    return c.json({ ok: true, scoreboard: [] })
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
      `SELECT t.id AS team_id, t.name AS team_name,
              COALESCE(SUM(s.points_awarded), 0) AS score,
              COUNT(s.id) AS solves,
              MAX(s.solved_at) AS last_solve_at
       FROM ctf_teams t
       LEFT JOIN solves s ON s.team_id = t.id AND s.competition_id = t.competition_id
       WHERE t.competition_id = ?
       GROUP BY t.id, t.name
       ORDER BY score DESC, last_solve_at ASC`
    )
    .bind(comp.id)
    .all()

  return c.json({ ok: true, scoreboard: results })
})
