# Local Development Guide

## 1. Prerequisites

- **Node.js** `>= 22`
- **pnpm** `10.x` (`corepack enable` or npm install `-g pnpm`)
- **Obsidian** (optional, for editing `D:\Note\CTF-Guide`)
- **Docker** (optional, for containerized dev)

## 2. Install Workspace Dependencies

```bash
pnpm install
```

This links all 10 workspace projects (`root`, `apps/api`, `apps/web`, `apps/admin`, and 6 `packages/*`) and runs `nuxt prepare` for both Nuxt 4 apps.

## 3. Running Applications

Run all apps in parallel via Turborepo:

```bash
pnpm run dev
```

Or run individually:

```bash
# Terminal 1 — Standalone Hono Worker (local D1/R2/KV simulation via Miniflare)
pnpm run dev:api       # http://127.0.0.1:8787

# Terminal 2 — Public website + private vault reader (proxies /api/* -> :8787)
pnpm run dev:web       # http://localhost:3000

# Terminal 3 — Admin dashboard (proxies /api/* -> :8787)
pnpm run dev:admin     # http://localhost:3001
```

## 4. Setting Up Local D1/R2/KV for Testing Login & Vault

1. Apply migrations locally:
   ```bash
   npx wrangler d1 migrations apply bytesbit-vault-db --local --config apps/api/wrangler.jsonc
   ```
2. Create `apps/api/.dev.vars` (gitignored!):
   ```ini
   VAULT_SYNC_TOKEN=local-dev-sync-token-change-me
   # Optional:
   # PASSWORD_PEPPER=local-dev-pepper-change-me
   ```
3. Provision a local admin user:
   ```bash
   pnpm run user:sql shahjabir "Shah Jabir" admin
   npx wrangler d1 execute bytesbit-vault-db --local --config apps/api/wrangler.jsonc --command "<GENERATED_SQL>"
   ```
4. Build and push your Obsidian vault into local D1 + R2:
   ```bash
   pnpm run vault:build
   VAULT_SYNC_URL="http://127.0.0.1:8787/api/vault/sync" \
   VAULT_SYNC_TOKEN="local-dev-sync-token-change-me" \
   pnpm run vault:push
   ```

## 5. Common Root Commands

| Command                 | Action                                                                                                   |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm run lint`         | ESLint 9 flat config across monorepo (ignores `.agents/`, `dist/`, `.nuxt/`, `docs/`, `infrastructure/`) |
| `pnpm run format`       | Prettier auto-format                                                                                     |
| `pnpm run format:check` | Prettier CI verification                                                                                 |
| `pnpm run typecheck`    | `turbo run typecheck` (`tsc --noEmit` on `@bytesbit/api`)                                                |
| `pnpm run test`         | `turbo run test` (Vitest unit + security/XSS/RBAC/sync tests)                                            |
| `pnpm run build`        | `turbo run build` (builds `api`, `web`, and `admin` in parallel)                                         |
| `pnpm run vault:build`  | Compiles & sanitizes Obsidian notes into `.private-vault/`                                               |
| `pnpm run vault:push`   | Atomic snapshot upload to `/api/vault/sync/*`                                                            |
| `pnpm run user:sql`     | Generates salted PBKDF2-SHA256 SQL `INSERT` (no-echo password prompt)                                    |

## 6. Code & Security Rules

- Never import files directly between `apps/*` — extract shared code into `packages/*`.
- Never commit `.dev.vars`, `.private-vault/`, `terraform.tfvars`, or plaintext passwords.
- Never bundle Markdown notes from `D:\Note\CTF-Guide` into `apps/web/public/` or `apps/web/shared/`.
- Always run `pnpm run lint && pnpm run format:check && pnpm run typecheck && pnpm run test && pnpm run build` before opening a PR.
