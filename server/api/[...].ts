import { apiApp } from '../app'

/**
 * Catch-all Nitro bridge that delegates all `/api/*` requests to Hono.js.
 * Works seamlessly in Node dev server and on Cloudflare Pages Functions.
 */
export default defineEventHandler((event) => {
  const request = toWebRequest(event)
  return apiApp.fetch(request)
})
