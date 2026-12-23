import { Hono } from 'hono'
import { sha256Hex, timingSafeEqualString } from '@bytesbit/auth'
import type { CtfEnv } from '../types/env'

/**
 * Reusable constant-time flag comparison helper ready for full auth/rate-limit wiring.
 */
export async function verifyFlagHash(
  submittedFlag: string,
  storedFlagHash: string
): Promise<boolean> {
  const submittedHash = await sha256Hex(submittedFlag.trim())
  return timingSafeEqualString(submittedHash, storedFlagHash)
}

export const submissionsRouter = new Hono<CtfEnv>()

submissionsRouter.post('/', (c) => {
  return c.json(
    {
      ok: false,
      error:
        'Flag submission endpoint is scaffolded only. Enable participant auth, rate limiting, and competition window validation before accepting live submissions.'
    },
    501
  )
})
