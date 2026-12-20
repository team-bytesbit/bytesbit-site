import type { Hono } from 'hono'

export interface AppBindings {
  /**
   * Add Cloudflare Workers / runtime bindings here when adding backend features:
   * - D1 Database: DB: D1Database
   * - KV Namespace: CACHE_KV: KVNamespace
   * - R2 Bucket: ASSETS_BUCKET: R2Bucket
   */
  CTF_TEAM_ID?: string
}

export interface AppVariables {
  requestId: string
}

export interface AppEnv {
  Bindings: AppBindings
  Variables: AppVariables
}

export type BitBytesHonoApp = Hono<AppEnv>
