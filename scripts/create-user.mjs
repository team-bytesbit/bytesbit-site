import crypto from 'node:crypto'
import readline from 'node:readline'

/**
 * Generates a D1 SQL INSERT statement for a private vault member using a
 * versioned PBKDF2-SHA256 hash compatible with Cloudflare Workers (100,000 cap).
 *
 * Security: NEVER accepts plaintext passwords via CLI arguments (avoids shell history / ps leaks).
 * Pass PASSWORD_PEPPER env var to match the production Worker secret if enabled.
 *
 * Usage (interactive no-echo prompt):
 *   node scripts/create-user.mjs <username> "<Display Name>" [admin|member]
 *
 * Usage (piped stdin):
 *   echo "<password>" | node scripts/create-user.mjs <username> "<Display Name>" [admin|member]
 */
const [, , rawUsername, displayName, roleArg = 'member', unexpectedArg] = process.argv

if (unexpectedArg) {
  console.error(
    '[create-user] Error: Do NOT pass passwords as CLI arguments (shell history exposure).'
  )
  console.error('Usage: node scripts/create-user.mjs <username> "<Display Name>" [admin|member]')
  process.exit(1)
}

const username = (rawUsername || '').trim().toLowerCase()
if (!username || !displayName || !/^[a-z0-9._-]{2,40}$/.test(username)) {
  console.error('Usage: node scripts/create-user.mjs <username> "<Display Name>" [admin|member]')
  console.error('Username must be 2–40 chars: lowercase letters, digits, dot, dash, underscore.')
  process.exit(1)
}

if (roleArg !== 'admin' && roleArg !== 'member') {
  console.error('[create-user] Role must be "admin" or "member".')
  process.exit(1)
}

function readPasswordHidden(promptText) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      let data = ''
      process.stdin.setEncoding('utf8')
      process.stdin.on('data', (chunk) => {
        data += chunk
      })
      process.stdin.on('end', () => resolve(data.replace(/\r?\n$/, '')))
      process.stdin.on('error', reject)
      return
    }

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stderr,
      terminal: true
    })
    // Suppress echoed characters while typing password
    rl._writeToOutput = function writeToOutput(stringToWrite) {
      if (rl.stdoutMuted) return
      process.stderr.write(stringToWrite)
    }
    process.stderr.write(promptText)
    rl.stdoutMuted = true
    rl.question('', (answer) => {
      rl.stdoutMuted = false
      process.stderr.write('\n')
      rl.close()
      resolve(answer)
    })
  })
}

async function main() {
  const password = await readPasswordHidden(`Enter password for "${username}": `)
  if (!password || password.length < 10) {
    console.error('[create-user] Password must be at least 10 characters.')
    process.exit(1)
  }

  const pepper = process.env.PASSWORD_PEPPER || ''
  const iterations = 100_000
  const salt = crypto.randomBytes(16)
  const keyInput = pepper
    ? crypto.createHmac('sha256', pepper).update(password, 'utf8').digest()
    : Buffer.from(password, 'utf8')

  const derived = crypto.pbkdf2Sync(keyInput, salt, iterations, 32, 'sha256')
  const algo = pepper ? 'pbkdf2-sha256-pepper' : 'pbkdf2-sha256'
  const saltHex = salt.toString('hex')
  const storedHash = `${algo}$${iterations}$${saltHex}$${derived.toString('hex')}`
  const id = crypto.randomUUID()

  const esc = (s) => String(s).replaceAll("'", "''")
  const sql = `INSERT INTO users (id, username, display_name, role, password_hash, password_salt, hash_algo, session_version, is_active) VALUES ('${esc(id)}', '${esc(username)}', '${esc(displayName)}', '${roleArg}', '${storedHash}', '${saltHex}', '${algo}', 1, 1);`

  console.error(
    `[create-user] Generated SQL using ${algo} (${iterations} iterations). Run via wrangler d1 execute (uses INSERT without overwrite).`
  )
  console.log(sql)
}

main().catch((err) => {
  console.error('[create-user] Failed:', err.message)
  process.exit(1)
})
