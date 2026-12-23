import { z } from 'zod'

export function slugifySegment(str: string): string {
  return String(str)
    .toLowerCase()
    .replace(/\.md$/i, '')
    .replace(/[^a-z0-9\u0980-\u09FF-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function isSafeSlug(slug: string): boolean {
  if (!slug || slug.length > 240) return false
  if (slug.startsWith('/') || slug.endsWith('/')) return false
  if (slug.includes('..') || slug.includes('\\') || slug.includes('\0')) return false
  if (slug.includes('//')) return false
  return /^[a-z0-9\u0980-\u09FF/_-]+$/i.test(slug)
}

export const MAX_LOGIN_BODY_BYTES = 4 * 1024
export const MAX_SYNC_BODY_BYTES = 5 * 1024 * 1024
export const MAX_NOTE_HTML_BYTES = 512 * 1024
export const MAX_NOTES_PER_BATCH = 20
export const MAX_TOTAL_NOTES = 2000
export const MAX_SEARCH_QUERY_LEN = 120

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(40)
  .regex(/^[a-z0-9._-]+$/, 'Username may only contain letters, numbers, dot, dash, underscore.')

export const userRoleSchema = z.enum(['admin', 'member'])

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(256)
})

export const searchQuerySchema = z.string().trim().max(MAX_SEARCH_QUERY_LEN)

export const revokeSessionsSchema = z.object({
  userId: z.string().uuid().optional()
})

export const adminUpdateStatusSchema = z.object({
  isActive: z.boolean()
})

export const adminUpdateRoleSchema = z.object({
  role: userRoleSchema
})

export const slugSchema = z.string().refine(isSafeSlug, 'Invalid note slug.')

export const tocItemSchema = z.object({
  depth: z.number().int().min(1).max(6),
  id: z.string().max(200),
  text: z.string().max(300)
})

export const syncNoteSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(300),
  sectionKey: z.string().trim().min(1).max(120),
  sectionTitle: z.string().trim().min(1).max(120),
  sectionTitleBn: z.string().trim().min(1).max(200),
  sortOrder: z.number().int().min(0).max(999).default(99),
  tags: z.array(z.string().trim().max(80)).max(40).default([]),
  excerpt: z.string().max(500).default(''),
  readingMinutes: z.number().int().min(1).max(600).default(1),
  wordCount: z.number().int().min(0).max(500_000).default(0),
  relPath: z.string().max(300).default(''),
  toc: z.array(tocItemSchema).max(300).default([]),
  html: z.string().max(MAX_NOTE_HTML_BYTES),
  prev: z
    .object({ slug: slugSchema, title: z.string().max(300) })
    .nullable()
    .default(null),
  next: z
    .object({ slug: slugSchema, title: z.string().max(300) })
    .nullable()
    .default(null)
})

export const snapshotIdSchema = z
  .string()
  .trim()
  .regex(/^snap_[a-zA-Z0-9_-]{8,64}$/, 'Invalid snapshotId.')

export const syncStartSchema = z.object({
  expectedCount: z.number().int().min(0).max(MAX_TOTAL_NOTES),
  source: z.string().trim().min(1).max(100).default('obsidian'),
  manifestHash: z.string().trim().max(128).optional()
})

export const syncChunkSchema = z.object({
  snapshotId: snapshotIdSchema,
  notes: z.array(syncNoteSchema).min(1).max(MAX_NOTES_PER_BATCH)
})

export const syncPublishSchema = z.object({
  snapshotId: snapshotIdSchema
})

export type LoginInput = z.infer<typeof loginSchema>
export type SyncNotePayload = z.infer<typeof syncNoteSchema>
