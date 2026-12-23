import { createBitBytesClient } from '@bytesbit/api-client'
import type { AuthUser } from '@bytesbit/types'

export function useAuth() {
  const config = useRuntimeConfig()
  const client = createBitBytesClient({ baseUrl: String(config.public.apiBase || '') })

  const user = useState<AuthUser | null>('bb-auth-user', () => null)
  const checked = useState<boolean>('bb-auth-checked', () => false)
  const loading = useState<boolean>('bb-auth-loading', () => false)

  async function fetchMe(force = false): Promise<AuthUser | null> {
    if (checked.value && !force) return user.value
    loading.value = true
    try {
      const { status, data } = await client.me()
      user.value = status === 200 && data.ok && data.user ? data.user : null
      checked.value = true
      return user.value
    } catch {
      user.value = null
      checked.value = true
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
      user.value = data.user
      checked.value = true
      return { ok: true }
    } catch {
      return { ok: false, error: 'Network error while signing in.' }
    } finally {
      loading.value = false
    }
  }

  async function logout(): Promise<void> {
    try {
      await client.logout()
    } finally {
      user.value = null
      checked.value = true
      await navigateTo('/login')
    }
  }

  return { user, checked, loading, fetchMe, login, logout }
}
