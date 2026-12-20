import crypto from 'node:crypto'

/**
 * Generates a D1 SQL INSERT statement for a private vault member using PBKDF2-SHA256.
 * Usage:
 *   node scripts/create-user.mjs <username> "<Display Name>" <password> [admin|member]
 *
 * Output SQL can be piped or run safely via:
 *   npx wrangler d1 execute bytesbit-vault-db --remote --command "<SQL>"
 */
const [, , username, displayName, password, roleArg = 'member'] = process.argv

if (!username || !displayName || !password) {
  console.error(
    'Usage: node scripts/create-user.mjs <username> "<Display Name>" <password> [admin|member]'
  )
  process.exit(1)
}

const role = roleArg === 'admin' ? 'admin' : 'member'
const id = crypto.randomUUID()
const salt = crypto.randomBytes(16)
const iterations = 100000
const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256')

const esc = (s) => String(s).replaceAll("'", "''")
const sql = `INSERT INTO users (id, username, display_name, role, password_hash, password_salt, is_active) VALUES ('${esc(id)}', '${esc(username.toLowerCase())}', '${esc(displayName)}', '${role}', '${hash.toString('hex')}', '${salt.toString('hex')}', 1) ON CONFLICT(username) DO UPDATE SET display_name=excluded.display_name, role=excluded.role, password_hash=excluded.password_hash, password_salt=excluded.password_salt, is_active=1;`

console.log(sql)
