import type { AuthUser } from '~~/shared/types'

export function useAuth() {
  const user = useState<AuthUser | null>('bb-auth-user', () => null)
  const checked = useState<boolean>('bb-auth-checked', () => false)
  const loading = useState<boolean>('bb-auth-loading', () => false)

  async function fetchMe(force = false): Promise<AuthUser | null> {
    if (checked.value && !force) return user.value
    loading.value = true
    try {
      const res = await fetch('/api/auth/me', {
        credentials: 'include'
      })
      if (!res.ok) {
        user.value = null
        checked.value = true
        return null
      }
      const data = (await res.json()) as { ok: boolean; user?: AuthUser }
      user.value = data.ok && data.user ? data.user : null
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
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = (await res.json()) as { ok: boolean; user?: AuthUser; error?: string }
      if (!res.ok || !data.ok || !data.user) {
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
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })
    } finally {
      user.value = null
      checked.value = true
      await navigateTo('/login')
    }
  }

  return { user, checked, loading, fetchMe, login, logout }
}
