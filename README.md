# BIT BYTES (`bytesbit.tech`)

Official multi-page website and **private authenticated Obsidian Vault** for the **Bit Bytes** CTF team (Bangladesh · [CTFtime #457983](https://ctftime.org/team/457983)), built with:

- **Frontend:** Nuxt 4 (`app/` directory structure) + Tailwind CSS (sharp monochrome + crimson design inspired by [hackratic.vercel.app](https://hackratic.vercel.app/), multi-page architecture)
- **Backend API:** Hono.js mounted via Nitro (`server/app.ts` + `server/api/[...].ts`)
- **Edge Storage (Cloudflare):**
  - **D1 (`DB`):** Users (PBKDF2-SHA256 salted hashes), private note metadata/search index, and audit logs
  - **R2 (`VAULT_BUCKET`):** Private compiled Obsidian notes (never publicly accessible, never bundled into `dist/`)
  - **KV (`SESSION_KV`):** Hashed session tokens (`HttpOnly; SameSite=Lax; Secure` cookies) & login rate limiting
  - _(Note: Cloudflare does not have a "k2" product — `KV` + `R2` + `D1` cover everything needed.)_

## Pages

| Route              | Access             | Purpose                                                   |
| ------------------ | ------------------ | --------------------------------------------------------- |
| `/`                | Public             | Full-screen tactical hero + multi-page directory          |
| `/about`           | Public             | Mission, ethics & legal disclaimer                        |
| `/members`         | Public             | `#01`–`#03` roster & rotating team responsibilities       |
| `/stats`           | Public             | Live CTFtime `#457983` stats via Hono `/api/ctftime/team` |
| `/events`          | Public             | Future post-CTF results & public writeups                 |
| `/contact`         | Public             | Email, GitHub, and CTFtime channels                       |
| `/login`           | Public             | Private team vault sign-in (no open registration)         |
| `/vault`           | **Private (Auth)** | Private Obsidian vault index & D1 search                  |
| `/vault/[...slug]` | **Private (Auth)** | Private note reader streaming from R2                     |

## Security Guarantee

- **Zero private notes in `dist/`:** `scripts/sync-content.mjs` outputs strictly to `.private-vault/` (gitignored). `/vault/**` and `/login` are configured with `ssr: false, prerender: false`.
- **Constant-time verification & Web Crypto:** Passwords use PBKDF2-SHA256 (100k iterations, random 16-byte salt). Session tokens are stored **SHA-256 hashed** in KV. `VAULT_SYNC_TOKEN` is checked in constant time.
- **Make your GitHub notes repo private:** Ensure `github.com/team-bytesbit/ctf-roadmap` is set to **Private** on GitHub so raw Markdown notes are never publicly readable.

## Quick Setup (Cloudflare D1, R2, KV)

1. Provision resources (via `wrangler` or `infra/terraform/`):
   ```bash
   npx wrangler d1 create bytesbit-vault-db
   npx wrangler r2 bucket create bytesbit-private-vault
   npx wrangler kv namespace create SESSION_KV
   ```
2. Update `database_id` and `id` in `wrangler.jsonc`.
3. Apply the D1 schema:
   ```bash
   npx wrangler d1 migrations apply bytesbit-vault-db --remote
   ```
4. Set the private sync secret (used only by `vault:push`):
   ```bash
   npx wrangler pages secret put VAULT_SYNC_TOKEN --project-name=bytesbit-site
   ```
5. Provision a team member account (generates salted PBKDF2-SHA256 SQL — no plaintext passwords stored in git):
   ```bash
   pnpm run user:sql shahjabir "Shah Jabir" "YOUR_STRONG_PASSWORD" admin
   # Run the output SQL via:
   npx wrangler d1 execute bytesbit-vault-db --remote --command "<SQL>"
   ```
6. Compile & push private Obsidian notes from `D:\Note\CTF-Guide` into D1 + R2:
   ```bash
   pnpm run vault:build
   VAULT_SYNC_TOKEN="your-secret" pnpm run vault:push
   ```

## Local Scripts

| Command                 | Description                                                         |
| ----------------------- | ------------------------------------------------------------------- |
| `pnpm run dev`          | Starts Nuxt 4 + Hono dev server on `http://localhost:3000`          |
| `pnpm run build`        | Builds public pages + Cloudflare Pages Hono Worker (`dist/`)        |
| `pnpm run vault:build`  | Compiles private Obsidian notes into `.private-vault/` (gitignored) |
| `pnpm run vault:push`   | Uploads `.private-vault/bundle.json` securely to `/api/vault/sync`  |
| `pnpm run user:sql`     | Generates a PBKDF2-SHA256 SQL `INSERT` for a vault member           |
| `pnpm run lint`         | Runs ESLint across app, server, and scripts                         |
| `pnpm run format:check` | Checks formatting with Prettier                                     |
