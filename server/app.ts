import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import team from '~~/shared/data/team.json'
import guideIndex from '~~/shared/data/generated/guide-index.json'
import { fetchCtfTimeTeam } from './utils/ctftime'
import type { AppEnv } from './types/hono'

export const apiApp = new Hono<AppEnv>().basePath('/api')

// Global middleware
apiApp.use('*', logger())
apiApp.use(
  '*',
  cors({
    origin: ['https://bytesbit.tech', 'http://localhost:3000'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization']
  })
)

apiApp.use('*', async (c, next) => {
  const requestId =
    c.req.header('x-request-id') ||
    (typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}`)
  c.set('requestId', requestId)
  c.header('x-request-id', requestId)
  await next()
})

// Health check
apiApp.get('/health', (c) => {
  return c.json({
    ok: true,
    service: 'bytesbit-api',
    framework: 'hono',
    timestamp: new Date().toISOString(),
    requestId: c.get('requestId')
  })
})

// Team metadata from shared JSON
apiApp.get('/team', (c) => {
  return c.json(team)
})

// Synced CTF-Guide statistics
apiApp.get('/guide/stats', (c) => {
  return c.json({
    syncedAt: guideIndex.syncedAt,
    source: guideIndex.source,
    totalFiles: guideIndex.totalFiles,
    totalWikiLinks: guideIndex.totalWikiLinks,
    sectionCount: guideIndex.sections.length
  })
})

// Proxied CTFtime team profile (CORS-safe for frontend & future KV caching)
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
      url: team.ctftimeUrl
    }
  })
})

// Future backend routes can be mounted cleanly here:
// apiApp.route('/writeups', writeupsRouter)
// apiApp.route('/auth', authRouter)
// apiApp.route('/events', eventsRouter)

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
