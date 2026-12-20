import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import team from '~~/shared/data/team.json'
import { fetchCtfTimeTeam } from './utils/ctftime'
import { authRouter } from './routes/auth'
import { vaultRouter } from './routes/vault'
import type { AppEnv } from './types/hono'

export const apiApp = new Hono<AppEnv>().basePath('/api')

// Global middleware
apiApp.use('*', logger())
apiApp.use(
  '*',
  cors({
    origin: ['https://bytesbit.tech', 'http://localhost:3000'],
    credentials: true,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization']
  })
)

apiApp.use('*', async (c, next) => {
  const requestId = c.req.header('x-request-id') || crypto.randomUUID()
  c.set('requestId', requestId)
  c.header('x-request-id', requestId)
  await next()
})

// Public endpoints
apiApp.get('/health', (c) => {
  return c.json({
    ok: true,
    service: 'bytesbit-api',
    framework: 'hono',
    storage: {
      d1: Boolean(c.env?.DB),
      r2: Boolean(c.env?.VAULT_BUCKET),
      kv: Boolean(c.env?.SESSION_KV)
    },
    timestamp: new Date().toISOString(),
    requestId: c.get('requestId')
  })
})

apiApp.get('/team', (c) => {
  return c.json(team)
})

apiApp.get('/ctftime/team', async (c) => {
  const data = await fetchCtfTimeTeam(String(team.ctftimeId))
  if (!data) {
    return c.json(
      {
        ok: false,
        error: 'Unable to reach CTFtime API right now',
        fallback: {
          id: team.ctftimeId,
          name: team.name,
          country: team.country,
          url: team.ctftimeUrl
        }
      },
      502
    )
  }

  return c.json({
    ok: true,
    team: {
      id: data.id,
      name: data.name,
      alias: data.primary_alias || team.alias,
      country: data.country || team.country,
      academic: Boolean(data.academic),
      url: team.ctftimeUrl,
      rating: data.rating || {}
    }
  })
})

// Auth & private Obsidian vault routers
apiApp.route('/auth', authRouter)
apiApp.route('/vault', vaultRouter)

apiApp.notFound((c) => {
  return c.json({ ok: false, error: 'API route not found', path: c.req.path }, 404)
})

apiApp.onError((err, c) => {
  console.error('[hono error]', err)
  return c.json(
    {
      ok: false,
      error: 'Internal server error',
      requestId: c.get('requestId')
    },
    500
  )
})
