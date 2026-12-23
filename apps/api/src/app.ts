import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import team from './data/team.json'
import { fetchCtfTimeTeam } from './utils/ctftime'
import { authRouter } from './routes/auth'
import { vaultRouter } from './routes/vault'
import { adminRouter } from './routes/admin'
import type { AppEnv } from './types/hono'

export const apiApp = new Hono<AppEnv>().basePath('/api')

apiApp.use('*', logger())
apiApp.use(
  '*',
  cors({
    origin: [
      'https://bytesbit.tech',
      'https://www.bytesbit.tech',
      'https://admin.bytesbit.tech',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3001'
    ],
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

// Minimal public health endpoint (no internal binding topology exposed)
apiApp.get('/health', (c) => {
  return c.json({
    ok: true,
    status: 'healthy',
    timestamp: new Date().toISOString()
  })
})

apiApp.get('/team', (c) => {
  return c.json(team)
})

apiApp.get('/ctftime/team', async (c) => {
  const data = await fetchCtfTimeTeam(String(team.ctftimeId))
  if (!data) {
    return c.json({ ok: false, error: 'Unable to reach CTFtime API right now' }, 502)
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

apiApp.route('/auth', authRouter)
apiApp.route('/vault', vaultRouter)
apiApp.route('/admin', adminRouter)

apiApp.notFound((c) => {
  return c.json({ ok: false, error: 'API route not found' }, 404)
})

apiApp.onError((err, c) => {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'unhandled_api_error',
      requestId: c.get('requestId'),
      path: c.req.path,
      message: err instanceof Error ? err.message : 'Unknown error'
    })
  )
  return c.json(
    {
      ok: false,
      error: 'Internal server error',
      requestId: c.get('requestId')
    },
    500
  )
})
