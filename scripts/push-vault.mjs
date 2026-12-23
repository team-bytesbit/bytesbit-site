import fs from 'node:fs'
import path from 'node:path'

const BUNDLE_PATH = path.join(process.cwd(), '.private-vault', 'bundle.json')
const BASE_URL = (process.env.VAULT_SYNC_URL || 'https://bytesbit.tech/api/vault/sync')
  .replace(/\/+$/, '')
  .trim()
const SYNC_TOKEN = (process.env.VAULT_SYNC_TOKEN || '').trim()

if (!fs.existsSync(BUNDLE_PATH)) {
  console.error(
    '[vault-push] Missing .private-vault/bundle.json. Run `pnpm run vault:build` first.'
  )
  process.exit(1)
}

if (!SYNC_TOKEN) {
  console.error('[vault-push] Missing VAULT_SYNC_TOKEN environment variable.')
  process.exit(1)
}

const bundle = JSON.parse(fs.readFileSync(BUNDLE_PATH, 'utf8'))
const headers = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${SYNC_TOKEN}`
}

async function postJson(endpoint, body) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`${endpoint} failed (${res.status}): ${text}`)
  }
  return res.json()
}

async function main() {
  const notes = Array.isArray(bundle.notes) ? bundle.notes : []
  console.log(`[vault-push] Starting snapshot sync for ${notes.length} note(s) -> ${BASE_URL}`)

  // Step 1: Start staged snapshot (supports 0 notes for empty-vault sync!)
  const startRes = await postJson('/start', {
    expectedCount: notes.length,
    source: bundle.source || 'obsidian',
    manifestHash: bundle.manifestHash
  })
  const snapshotId = startRes.snapshotId
  console.log(`[vault-push] Snapshot created: ${snapshotId}`)

  // Step 2: Upload notes in batches
  const batchSize = 5
  let uploaded = 0
  for (let i = 0; i < notes.length; i += batchSize) {
    const batch = notes.slice(i, i + batchSize)
    await postJson('/chunk', { snapshotId, notes: batch })
    uploaded += batch.length
    console.log(`[vault-push] Uploaded ${uploaded}/${notes.length}`)
  }

  // Step 3: Atomically publish snapshot & delete obsolete notes/R2 objects
  const pubRes = await postJson('/publish', { snapshotId })
  console.log(
    `[vault-push] Published snapshot ${pubRes.snapshotId} (active=${pubRes.activeNotes}, deleted=${pubRes.deletedNotes})`
  )
}

main().catch((err) => {
  console.error(`[vault-push] Sync aborted (previous active snapshot preserved): ${err.message}`)
  process.exit(1)
})
