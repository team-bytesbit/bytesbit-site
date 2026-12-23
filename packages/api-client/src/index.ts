import type {
  AdminUserRecord,
  AuditLogEntry,
  AuthUser,
  VaultNote,
  VaultSection,
  VaultSnapshotRecord
} from '@bytesbit/types'

export interface ApiClientOptions {
  baseUrl?: string
}

export function createBitBytesClient(options: ApiClientOptions = {}) {
  const base = (options.baseUrl || '').replace(/\/+$/, '')

  async function request<T>(
    path: string,
    init: RequestInit = {}
  ): Promise<{ status: number; data: T }> {
    const res = await fetch(`${base}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers || {})
      }
    })
    const data = (await res.json()) as T
    return { status: res.status, data }
  }

  return {
    health: () => request<{ ok: boolean; status: string; timestamp: string }>('/api/health'),
    me: () => request<{ ok: boolean; user?: AuthUser; error?: string }>('/api/auth/me'),
    login: (username: string, password: string) =>
      request<{ ok: boolean; user?: AuthUser; error?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      }),
    logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
    revokeAll: (userId?: string) =>
      request<{ ok: boolean; revokedUserId?: string; error?: string }>('/api/auth/revoke-all', {
        method: 'POST',
        body: JSON.stringify(userId ? { userId } : {})
      }),
    vaultIndex: () =>
      request<{ ok: boolean; totalNotes?: number; sections?: VaultSection[]; error?: string }>(
        '/api/vault/index'
      ),
    vaultSearch: (q: string) =>
      request<{
        ok: boolean
        results?: {
          slug: string
          title: string
          section: string
          excerpt: string
          readingMinutes: number
        }[]
        error?: string
      }>(`/api/vault/search?q=${encodeURIComponent(q)}`),
    vaultNote: (slug: string) =>
      request<{ ok: boolean; note?: VaultNote; error?: string }>(
        `/api/vault/notes/${encodeURIComponent(slug)}`
      ),
    adminUsers: () =>
      request<{ ok: boolean; users?: AdminUserRecord[]; error?: string }>('/api/admin/users'),
    adminSetUserStatus: (id: string, isActive: boolean) =>
      request<{ ok: boolean; error?: string }>(
        `/api/admin/users/${encodeURIComponent(id)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isActive })
        }
      ),
    adminSetUserRole: (id: string, role: 'admin' | 'member') =>
      request<{ ok: boolean; error?: string }>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role })
      }),
    adminSyncStatus: () =>
      request<{
        ok: boolean
        activeSnapshotId?: string
        activeNotes?: number
        snapshots?: VaultSnapshotRecord[]
        error?: string
      }>('/api/admin/sync/status'),
    adminAudit: () =>
      request<{ ok: boolean; logs?: AuditLogEntry[]; error?: string }>('/api/admin/audit')
  }
}
