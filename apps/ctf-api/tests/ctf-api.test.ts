import { describe, expect, it } from 'vitest'
import { sha256Hex } from '@bytesbit/auth'
import { ctfApp } from '../src/app'
import { verifyFlagHash } from '../src/routes/submissions'

describe('@bytesbit/ctf-api Skeleton', () => {
  it('returns healthy status and empty defaults when DB is unbound', async () => {
    const h = await ctfApp.request('/api/ctf/health')
    expect(h.status).toBe(200)
    expect(((await h.json()) as { service: string }).service).toBe('bytesbit-ctf-api')

    const c = await ctfApp.request('/api/ctf/competitions')
    expect(c.status).toBe(200)
    expect(((await c.json()) as { competitions: unknown[] }).competitions).toEqual([])
  })

  it('keeps submissions disabled (501) until participant auth is implemented', async () => {
    const res = await ctfApp.request('/api/ctf/submissions', { method: 'POST' })
    expect(res.status).toBe(501)
  })

  it('verifies hashed flags in constant time', async () => {
    const hash = await sha256Hex('BB{test_flag}')
    expect(await verifyFlagHash('BB{test_flag}', hash)).toBe(true)
    expect(await verifyFlagHash('BB{wrong_flag}', hash)).toBe(false)
  })
})
