import { createBitBytesClient } from '@bytesbit/api-client'
import type { AuthUser } from '@bytesbit/types'

export function useAdminAuth() {
  const config = useRuntimeConfig()
  const client = createBitBytesClient({ baseUrl: String(config.public.apiBase || '') })
  const user = useState<AuthUser | null>('bb-admin-user', () => null)
  const loading = useState<boolean>('bb-admin-loading', () => false)

  async function fetchAdmin(): Promise<AuthUser | null> {
    loading.value = true
    try {
      const { status, data } = await client.me()
      if (status !== 200 || !data.ok || !data.user || data.user.role !== 'admin') {
        user.value = null
        return null
      }
      user.value = data.user
      return data.user
    } catch {
      user.value = null
      return null
    } finally {
      loading.value = false
    }
  }

  async function login(
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> {
    loading.value = true
    try {
      const { status, data } = await client.login(username, password)
      if (status !== 200 || !data.ok || !data.user) {
        return { ok: false, error: data.error || 'Authentication failed.' }
      }
      if (data.user.role !== 'admin') {
        await client.logout()
        return { ok: false, error: 'Admin role required.' }
      }
      user.value = data.user
      return { ok: true }
    } catch {
      return { ok: false, error: 'Network error while signing in.' }
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    await client.logout().catch(() => undefined)
    user.value = null
    await navigateTo('/login')
  }

  return { client, user, loading, fetchAdmin, login, logout }
}
