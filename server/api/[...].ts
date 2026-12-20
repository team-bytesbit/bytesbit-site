import { apiApp } from '../app'
import type { AppBindings } from '../types/hono'

/**
 * Catch-all Nitro bridge forwarding `/api/*` requests to Hono.js
 * with Cloudflare Pages / Workers bindings (`DB`, `VAULT_BUCKET`, `SESSION_KV`, secrets).
 */
export default defineEventHandler((event) => {
  const request = toWebRequest(event)
  const cfEnv = (event.context.cloudflare?.env || {}) as AppBindings
  return apiApp.fetch(request, cfEnv)
})
