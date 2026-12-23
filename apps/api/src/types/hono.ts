import type { Hono } from 'hono'
import type { AuthUser } from '@bytesbit/types'

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>
  run(): Promise<{ success: boolean }>
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>
}

export interface R2ObjectBodyLike {
  text(): Promise<string>
  json<T = unknown>(): Promise<T>
  readonly body: ReadableStream
}

export interface R2BucketLike {
  get(key: string): Promise<R2ObjectBodyLike | null>
  put(
    key: string,
    value: string | ArrayBuffer | ReadableStream,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>
  delete(key: string | string[]): Promise<void>
}

export interface KVNamespaceLike {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
  delete(key: string): Promise<void>
}

export interface AppBindings {
  DB?: D1DatabaseLike
  VAULT_BUCKET?: R2BucketLike
  SESSION_KV?: KVNamespaceLike
  VAULT_SYNC_TOKEN?: string
  PASSWORD_PEPPER?: string
  CTF_TEAM_ID?: string
  SITE_URL?: string
}

export interface AppVariables {
  requestId: string
  user?: AuthUser
}

export interface AppEnv {
  Bindings: AppBindings
  Variables: AppVariables
}

export type BitBytesHonoApp = Hono<AppEnv>
