import fs from 'node:fs'
import path from 'node:path'

const BUNDLE_PATH = path.join(process.cwd(), '.private-vault', 'bundle.json')
const TARGET_URL = (process.env.VAULT_SYNC_URL || 'https://bytesbit.tech/api/vault/sync').trim()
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

async function main() {
  console.log(`[vault-push] Uploading ${bundle.notes.length} private notes to ${TARGET_URL}...`)
  let uploaded = 0

  // Upload in small batches to stay comfortably under Worker request limits
  const batchSize = 5
  for (let i = 0; i < bundle.notes.length; i += batchSize) {
    const batch = bundle.notes.slice(i, i + batchSize)
    const res = await fetch(TARGET_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SYNC_TOKEN}`
      },
      body: JSON.stringify({ notes: batch })
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error(
        `[vault-push] Failed on batch ${i}-${i + batch.length}: ${res.status} ${errText}`
      )
      process.exit(1)
    }
    uploaded += batch.length
    console.log(`[vault-push] Uploaded ${uploaded}/${bundle.notes.length}`)
  }

  console.log('[vault-push] All private notes synced to Cloudflare D1 + R2.')
}

main()
