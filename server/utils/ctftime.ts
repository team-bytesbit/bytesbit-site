import type { CtfTimeTeamResponse } from '~~/shared/types'

const DEFAULT_TEAM_ID = '457983'

export async function fetchCtfTimeTeam(
  teamId = DEFAULT_TEAM_ID
): Promise<CtfTimeTeamResponse | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)

  try {
    const res = await fetch(`https://ctftime.org/api/v1/teams/${encodeURIComponent(teamId)}/`, {
      headers: {
        'User-Agent': 'bytesbit-site/1.0 (+https://bytesbit.tech)',
        Accept: 'application/json'
      },
      signal: controller.signal
    })

    if (!res.ok) return null
    return (await res.json()) as CtfTimeTeamResponse
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
