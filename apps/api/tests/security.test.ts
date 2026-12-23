import { describe, expect, it } from 'vitest'
import { sanitizeVaultHtml } from '@bytesbit/markdown'
import {
  isSafeSlug,
  loginSchema,
  searchQuerySchema,
  slugifySegment,
  snapshotIdSchema,
  syncStartSchema,
  usernameSchema
} from '@bytesbit/schemas'
import {
  hashPassword,
  MAX_WORKERS_PBKDF2_ITERATIONS,
  timingSafeEqualString,
  verifyPasswordWithUpgrade
} from '@bytesbit/auth'
import { apiApp } from '../src/app'
import type {
  AppBindings,
  D1DatabaseLike,
  D1PreparedStatementLike,
  KVNamespaceLike,
  R2BucketLike
} from '../src/types/hono'

describe('Stored XSS Sanitization (P0.3)', () => {
  it('strips script tags, event handlers, javascript URLs, iframes, and svg onload', () => {
    const dirty = [
      '<script>alert(1)</script>',
      '<img src="x" onerror="alert(2)">',
      '<a href="javascript:alert(3)">evil</a>',
      '<a href="vbscript:msgbox(1)">vb</a>',
      '<iframe src="https://evil.example"></iframe>',
      '<object data="evil.swf"></object>',
      '<svg onload="alert(4)"></svg>',
      '<p onclick="alert(5)">Safe text</p>'
    ].join('\n')

    const clean = sanitizeVaultHtml(dirty)
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('onerror')
    expect(clean).not.toContain('onclick')
    expect(clean).not.toContain('onload')
    expect(clean).not.toContain('javascript:')
    expect(clean).not.toContain('vbscript:')
    expect(clean).not.toContain('<iframe')
    expect(clean).not.toContain('<object')
    expect(clean).not.toContain('<svg')
    expect(clean).toContain('<p>Safe text</p>')
  })

  it('preserves callouts, code blocks, checkboxes, and safe links', () => {
    const safe = [
      '<div class="ctf-callout ctf-callout-tip"><div class="ctf-callout-title"><span class="ctf-callout-badge">TIP</span><span>Note</span></div><div class="ctf-callout-body"><p>Read <a href="/vault/01-intro/hello">Hello</a></p></div></div>',
      '<pre><code class="hljs language-python"><span class="hljs-keyword">print</span>(1)</code></pre>',
      '<ul><li><input type="checkbox" checked onclick="alert(1)"> Done</li></ul>',
      '<p><a href="https://portswigger.net">PortSwigger</a></p>'
    ].join('\n')

    const clean = sanitizeVaultHtml(safe)
    expect(clean).toContain('ctf-callout-tip')
    expect(clean).toContain('language-python')
    expect(clean).toContain('hljs-keyword')
    expect(clean).toContain('href="/vault/01-intro/hello"')
    expect(clean).toContain('disabled="disabled"')
    expect(clean).not.toContain('onclick')
    expect(clean).toContain('rel="noopener noreferrer nofollow"')
  })
})

describe('Slug & Schema Validation (@bytesbit/schemas)', () => {
  it('blocks path traversal and unsafe slugs', () => {
    expect(isSafeSlug('05-core-topics/web')).toBe(true)
    expect(isSafeSlug('../etc/passwd')).toBe(false)
    expect(isSafeSlug('foo\\bar')).toBe(false)
    expect(isSafeSlug('/leading-slash')).toBe(false)
    expect(isSafeSlug('bad\0byte')).toBe(false)
    expect(slugifySegment('01 Introduction.md')).toBe('01-introduction')
  })

  it('validates usernames, login, search, and snapshot payloads', () => {
    expect(usernameSchema.safeParse('ShahJabir').success).toBe(true)
    expect(usernameSchema.safeParse('bad user!').success).toBe(false)
    expect(loginSchema.safeParse({ username: 'admin', password: 'secret-password' }).success).toBe(
      true
    )
    expect(searchQuerySchema.safeParse('x'.repeat(121)).success).toBe(false)
    expect(snapshotIdSchema.safeParse('snap_12345678_abcd').success).toBe(true)
    expect(syncStartSchema.safeParse({ expectedCount: 0 }).success).toBe(true)
  })
})

describe('Password Hashing & Timing-Safe Compare (@bytesbit/auth)', () => {
  it('hashes and verifies versioned PBKDF2-SHA256 passwords within Workers cap', async () => {
    const { storedHash, saltHex, algo } = await hashPassword('CorrectHorseBatteryStaple!')
    expect(algo).toBe('pbkdf2-sha256')
    expect(storedHash.startsWith(`pbkdf2-sha256$${MAX_WORKERS_PBKDF2_ITERATIONS}$`)).toBe(true)
    expect(
      await verifyPasswordWithUpgrade('CorrectHorseBatteryStaple!', storedHash, saltHex)
    ).toEqual({
      valid: true,
      needsUpgrade: false
    })
    expect(await verifyPasswordWithUpgrade('WrongPassword!', storedHash, saltHex)).toEqual({
      valid: false,
      needsUpgrade: false
    })
  })

  it('supports peppered hashes and marks unpeppered hashes for upgrade', async () => {
    const pepper = 'test-pepper-secret-value-1234567890'
    const legacy = await hashPassword('SuperSecretPass123!')
    expect(
      await verifyPasswordWithUpgrade(
        'SuperSecretPass123!',
        legacy.storedHash,
        legacy.saltHex,
        pepper
      )
    ).toEqual({ valid: true, needsUpgrade: true })

    const peppered = await hashPassword('SuperSecretPass123!', pepper)
    expect(
      await verifyPasswordWithUpgrade(
        'SuperSecretPass123!',
        peppered.storedHash,
        peppered.saltHex,
        pepper
      )
    ).toEqual({ valid: true, needsUpgrade: false })
    expect(
      await verifyPasswordWithUpgrade('SuperSecretPass123!', peppered.storedHash, peppered.saltHex)
    ).toEqual({ valid: false, needsUpgrade: false })
  })

  it('rejects >100k iteration hashes cleanly and compares strings in constant time', async () => {
    expect(
      await verifyPasswordWithUpgrade(
        'anything',
        'pbkdf2-sha256$600000$0102030405060708$00112233',
        '0102030405060708'
      )
    ).toEqual({ valid: false, needsUpgrade: false })
    expect(timingSafeEqualString('abc', 'abc')).toBe(true)
    expect(timingSafeEqualString('abc', 'abd')).toBe(false)
  })
})

function createMockEnv() {
  const kvStore = new Map<string, string>()
  const r2Store = new Map<string, string>()
  const users = new Map<
    string,
    {
      id: string
      username: string
      display_name: string
      role: 'admin' | 'member'
      password_hash: string
      password_salt: string
      is_active: number
      session_version: number
      hash_algo: string
      created_at: string
      updated_at: string | null
    }
  >()
  const notes = new Map<string, Record<string, unknown>>()
  const snapshots = new Map<
    string,
    {
      id: string
      state: string
      expected_count: number
      uploaded_count: number
      source: string
      manifest_hash: string | null
      created_at: string
      published_at: string | null
    }
  >()
  const state = new Map<string, string>([['active_snapshot_id', '']])
  const auditLogs: unknown[] = []

  const kv: KVNamespaceLike = {
    get: async (k) => kvStore.get(k) ?? null,
    put: async (k, v) => {
      kvStore.set(k, v)
    },
    delete: async (k) => {
      kvStore.delete(k)
    }
  }

  const bucket: R2BucketLike = {
    async get(key) {
      const val = r2Store.get(key)
      if (!val) return null
      return {
        text: async () => val,
        json: async <T = unknown>() => JSON.parse(val) as T,
        body: new ReadableStream()
      }
    },
    async put(key, value) {
      r2Store.set(key, typeof value === 'string' ? value : '')
    },
    async delete(key) {
      const keys = Array.isArray(key) ? key : [key]
      for (const k of keys) r2Store.delete(k)
    }
  }

  function makeStmt(query: string, params: unknown[] = []): D1PreparedStatementLike {
    const q = query.replace(/\s+/g, ' ').trim()
    return {
      bind: (...values: unknown[]) => makeStmt(query, values),
      async first<T = Record<string, unknown>>() {
        if (q.includes('FROM users WHERE username = ?')) {
          return ([...users.values()].find((r) => r.username === params[0]) as unknown as T) ?? null
        }
        if (q.includes('FROM users WHERE id = ?')) {
          return (users.get(String(params[0])) as unknown as T) ?? null
        }
        if (q.includes('FROM vault_state WHERE key = ?')) {
          const val = state.get(String(params[0]))
          return val !== undefined ? ({ value: val } as unknown as T) : null
        }
        if (q.includes('FROM vault_snapshots WHERE id = ?')) {
          return (snapshots.get(String(params[0])) as unknown as T) ?? null
        }
        if (q.includes('SELECT COUNT(*) AS cnt FROM notes_meta WHERE snapshot_id = ?')) {
          const cnt = [...notes.values()].filter((n) => n.snapshot_id === params[0]).length
          return { cnt } as unknown as T
        }
        if (q.includes('SELECT r2_key FROM notes_meta WHERE slug = ? AND snapshot_id = ?')) {
          const n = notes.get(String(params[0]))
          if (!n || n.snapshot_id !== params[1]) return null
          return { r2_key: n.r2_key } as unknown as T
        }
        return null
      },
      async all<T = Record<string, unknown>>() {
        if (q.includes('FROM users ORDER BY created_at ASC')) {
          return { results: [...users.values()] as T[], success: true }
        }
        if (q.includes('FROM vault_snapshots ORDER BY created_at DESC')) {
          return { results: [...snapshots.values()] as T[], success: true }
        }
        if (q.includes('FROM notes_meta WHERE snapshot_id IS NULL OR snapshot_id != ?')) {
          return {
            results: [...notes.values()].filter(
              (n) => !n.snapshot_id || n.snapshot_id !== params[0]
            ) as T[],
            success: true
          }
        }
        if (q.includes('FROM notes_meta WHERE snapshot_id = ?')) {
          return {
            results: [...notes.values()].filter((n) => n.snapshot_id === params[0]) as T[],
            success: true
          }
        }
        if (q.includes('FROM audit_logs')) {
          return { results: auditLogs as T[], success: true }
        }
        return { results: [], success: true }
      },
      async run() {
        if (q.startsWith('INSERT INTO audit_logs')) {
          auditLogs.push({
            id: params[0],
            user_id: params[1],
            action: params[2],
            target: params[3]
          })
        } else if (q.startsWith('INSERT INTO vault_snapshots')) {
          snapshots.set(String(params[0]), {
            id: String(params[0]),
            state: 'staging',
            expected_count: Number(params[1]),
            uploaded_count: 0,
            source: String(params[2]),
            manifest_hash: (params[3] as string) || null,
            created_at: new Date().toISOString(),
            published_at: null
          })
        } else if (q.startsWith('INSERT INTO notes_meta')) {
          notes.set(String(params[0]), {
            slug: params[0],
            r2_key: params[1],
            title: params[2],
            section_key: params[3],
            section_title: params[4],
            section_title_bn: params[5],
            tags_json: params[6],
            excerpt: params[7],
            reading_minutes: params[8],
            word_count: params[9],
            rel_path: params[10],
            sort_order: params[11],
            snapshot_id: params[12],
            updated_at: new Date().toISOString()
          })
        } else if (q.startsWith('UPDATE vault_snapshots SET uploaded_count')) {
          const snap = snapshots.get(String(params[1]))
          if (snap) snap.uploaded_count += Number(params[0])
        } else if (q.includes("SET state = 'superseded' WHERE state = 'active'")) {
          for (const s of snapshots.values()) {
            if (s.state === 'active') s.state = 'superseded'
          }
        } else if (q.includes("SET state = 'active'")) {
          const snap = snapshots.get(String(params[0]))
          if (snap) snap.state = 'active'
        } else if (q.startsWith('INSERT INTO vault_state')) {
          state.set('active_snapshot_id', String(params[0]))
        } else if (q.startsWith('DELETE FROM notes_meta')) {
          for (const [slug, n] of notes.entries()) {
            if (!n.snapshot_id || n.snapshot_id !== params[0]) notes.delete(slug)
          }
        } else if (q.includes('SET session_version = session_version + 1')) {
          const u = users.get(String(params[0]))
          if (u) u.session_version += 1
        }
        return { success: true }
      }
    }
  }

  const db: D1DatabaseLike = {
    prepare: (q) => makeStmt(q),
    async batch(stmts) {
      const results = []
      for (const s of stmts) results.push(await s.run())
      return results
    }
  }

  const env: AppBindings = {
    DB: db,
    VAULT_BUCKET: bucket,
    SESSION_KV: kv,
    VAULT_SYNC_TOKEN: 'sync-secret-test-token-123456'
  }

  return { env, users, r2Store }
}

describe('@bytesbit/api Security, Vault & Admin RBAC Integration', () => {
  it('returns minimal /api/health and blocks unauthenticated vault/admin routes', async () => {
    const { env } = createMockEnv()
    const health = await apiApp.request('/api/health', {}, env)
    expect(health.status).toBe(200)
    expect(((await health.json()) as Record<string, unknown>).storage).toBeUndefined()

    for (const p of ['/api/vault/index', '/api/vault/fake/sync', '/api/admin/users']) {
      const res = await apiApp.request(p, {}, env)
      expect(res.status).toBe(401)
      expect(res.headers.get('cache-control')).toContain('private, no-store')
    }
  })

  it('enforces RBAC on /api/admin/* (member gets 403, admin gets 200)', async () => {
    const { env, users } = createMockEnv()
    const pw = await hashPassword('MemberPass!1234')
    users.set('m-1', {
      id: 'm-1',
      username: 'member1',
      display_name: 'Member One',
      role: 'member',
      password_hash: pw.storedHash,
      password_salt: pw.saltHex,
      is_active: 1,
      session_version: 1,
      hash_algo: pw.algo,
      created_at: new Date().toISOString(),
      updated_at: null
    })
    users.set('a-1', {
      id: 'a-1',
      username: 'admin1',
      display_name: 'Admin One',
      role: 'admin',
      password_hash: pw.storedHash,
      password_salt: pw.saltHex,
      is_active: 1,
      session_version: 1,
      hash_algo: pw.algo,
      created_at: new Date().toISOString(),
      updated_at: null
    })

    const mLogin = await apiApp.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://admin.bytesbit.tech' },
        body: JSON.stringify({ username: 'member1', password: 'MemberPass!1234' })
      },
      env
    )
    const mCookie = (mLogin.headers.get('set-cookie') || '').split(';')[0] || ''
    expect(
      (await apiApp.request('/api/admin/users', { headers: { Cookie: mCookie } }, env)).status
    ).toBe(403)

    const aLogin = await apiApp.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://admin.bytesbit.tech' },
        body: JSON.stringify({ username: 'admin1', password: 'MemberPass!1234' })
      },
      env
    )
    const aCookie = (aLogin.headers.get('set-cookie') || '').split(';')[0] || ''
    expect(
      (await apiApp.request('/api/admin/users', { headers: { Cookie: aCookie } }, env)).status
    ).toBe(200)
    expect(
      (await apiApp.request('/api/admin/sync/status', { headers: { Cookie: aCookie } }, env)).status
    ).toBe(200)
  })

  it('blocks CSRF Origin and supports deletion-aware XSS-safe snapshot sync + deactivation', async () => {
    const { env, users, r2Store } = createMockEnv()
    const pw = await hashPassword('StrongVaultPassword!99')
    users.set('u-1', {
      id: 'u-1',
      username: 'shahjabir',
      display_name: 'Shah Jabir',
      role: 'admin',
      password_hash: pw.storedHash,
      password_salt: pw.saltHex,
      is_active: 1,
      session_version: 1,
      hash_algo: pw.algo,
      created_at: new Date().toISOString(),
      updated_at: null
    })

    const csrfRes = await apiApp.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
        body: JSON.stringify({ username: 'shahjabir', password: 'StrongVaultPassword!99' })
      },
      env
    )
    expect(csrfRes.status).toBe(403)

    const loginRes = await apiApp.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://bytesbit.tech' },
        body: JSON.stringify({ username: 'shahjabir', password: 'StrongVaultPassword!99' })
      },
      env
    )
    const cookiePair = (loginRes.headers.get('set-cookie') || '').split(';')[0] || ''

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: 'Bearer sync-secret-test-token-123456'
    }
    const { snapshotId: snap1 } = (await (
      await apiApp.request(
        '/api/vault/sync/start',
        { method: 'POST', headers: authHeaders, body: JSON.stringify({ expectedCount: 1 }) },
        env
      )
    ).json()) as { snapshotId: string }

    await apiApp.request(
      '/api/vault/sync/chunk',
      {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          snapshotId: snap1,
          notes: [
            {
              slug: '05-core-topics/web',
              title: 'Web XSS Test',
              sectionKey: '05-core-topics',
              sectionTitle: 'Core Topics',
              sectionTitleBn: '০৫ · কোর টপিক',
              sortOrder: 5,
              tags: ['web'],
              excerpt: 'XSS test',
              readingMinutes: 1,
              wordCount: 5,
              relPath: '05-Core-Topics/Web.md',
              toc: [],
              html: '<p>Hi</p><script>alert(1)</script><img src=x onerror=alert(1)>',
              prev: null,
              next: null
            }
          ]
        })
      },
      env
    )
    await apiApp.request(
      '/api/vault/sync/publish',
      { method: 'POST', headers: authHeaders, body: JSON.stringify({ snapshotId: snap1 }) },
      env
    )

    const noteRes = await apiApp.request(
      '/api/vault/notes/05-core-topics/web',
      { headers: { Cookie: cookiePair } },
      env
    )
    const noteBody = (await noteRes.json()) as { note: { html: string } }
    expect(noteBody.note.html).toContain('<p>Hi</p>')
    expect(noteBody.note.html).not.toContain('<script')
    expect(noteBody.note.html).not.toContain('onerror')

    // Empty snapshot purges stale notes & R2 objects
    const { snapshotId: snap2 } = (await (
      await apiApp.request(
        '/api/vault/sync/start',
        { method: 'POST', headers: authHeaders, body: JSON.stringify({ expectedCount: 0 }) },
        env
      )
    ).json()) as { snapshotId: string }
    await apiApp.request(
      '/api/vault/sync/publish',
      { method: 'POST', headers: authHeaders, body: JSON.stringify({ snapshotId: snap2 }) },
      env
    )
    expect(r2Store.size).toBe(0)

    // Deactivation immediately invalidates session
    users.get('u-1')!.is_active = 0
    expect(
      (await apiApp.request('/api/auth/me', { headers: { Cookie: cookiePair } }, env)).status
    ).toBe(401)
  })
})
