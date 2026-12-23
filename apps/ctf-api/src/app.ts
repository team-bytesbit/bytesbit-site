import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { competitionsRouter } from './routes/competitions'
import { challengesRouter } from './routes/challenges'
import { scoreboardRouter } from './routes/scoreboard'
import { submissionsRouter } from './routes/submissions'
import type { CtfEnv } from './types/env'

export const ctfApp = new Hono<CtfEnv>().basePath('/api/ctf')

ctfApp.use('*', logger())
ctfApp.use(
  '*',
  cors({
    origin: ['https://ctf.bytesbit.tech', 'http://localhost:3002', 'http://127.0.0.1:3002'],
    credentials: true
  })
)

ctfApp.get('/health', (c) => {
  return c.json({
    ok: true,
    service: 'bytesbit-ctf-api',
    status: 'scaffold',
    timestamp: new Date().toISOString()
  })
})

ctfApp.route('/competitions', competitionsRouter)
ctfApp.route('/competitions', challengesRouter)
ctfApp.route('/competitions', scoreboardRouter)
ctfApp.route('/submissions', submissionsRouter)

ctfApp.notFound((c) => c.json({ ok: false, error: 'CTF API route not found' }, 404))
