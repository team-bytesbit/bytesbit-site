# Cloudflare Deployment Guide

> **Note (P0.1):** Production GitHub Actions deployment workflow (`.github/workflows/deploy.yml`) and Cloudflare secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) have been **intentionally removed/deferred** until launch. CI validation (`.github/workflows/ci.yml`) remains active.

---

## 1. Deployment Topology

| App               | Platform           | Production Domain                               | Config / Output                                  |
| ----------------- | ------------------ | ----------------------------------------------- | ------------------------------------------------ |
| `@bytesbit/api`   | Cloudflare Workers | `api.bytesbit.tech` (or Workers route `/api/*`) | `apps/api/wrangler.jsonc` (`main: src/index.ts`) |
| `@bytesbit/web`   | Cloudflare Pages   | `bytesbit.tech` (+ `www` redirect)              | `apps/web/dist` (project: `bytesbit-site`)       |
| `@bytesbit/admin` | Cloudflare Pages   | `admin.bytesbit.tech`                           | `apps/admin/dist` (project: `bytesbit-admin`)    |

---

## 2. Step 1 — Provision Cloudflare Resources

### Option A: Wrangler CLI

```bash
# 1. D1 relational database
npx wrangler d1 create bytesbit-vault-db

# 2. Private R2 bucket
npx wrangler r2 bucket create bytesbit-private-vault

# 3. Workers KV namespace (sessions & rate limits)
npx wrangler kv namespace create SESSION_KV
```

Copy the returned `database_id` and KV `id` into `apps/api/wrangler.jsonc` (replacing `REPLACE_WITH_D1_DATABASE_ID` and `REPLACE_WITH_KV_NAMESPACE_ID`).

### Option B: Terraform (`infrastructure/terraform/`)

```bash
cd infrastructure/terraform
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars with your Cloudflare token, account ID, and zone ID
terraform init
terraform plan
terraform apply
```

Copy the printed `d1_database_id` and `kv_namespace_id` outputs into `apps/api/wrangler.jsonc`.

---

## 3. Step 2 — Apply D1 Migrations

```bash
npx wrangler d1 migrations apply bytesbit-vault-db --remote --config apps/api/wrangler.jsonc
```

Applies:

- `apps/api/migrations/0001_init.sql` (`users`, `notes_meta`, `audit_logs`)
- `apps/api/migrations/0002_security_and_snapshots.sql` (`session_version`, `hash_algo`, `vault_snapshots`, `vault_state`)

---

## 4. Step 3 — Configure Worker Secrets

Never commit secrets to Git or `wrangler.jsonc`. Set them interactively via Wrangler:

```bash
# Required for vault snapshot sync (generate with: openssl rand -hex 32)
pnpm --filter @bytesbit/api exec wrangler secret put VAULT_SYNC_TOKEN

# Optional, strongly recommended defense-in-depth alongside PBKDF2-100k
pnpm --filter @bytesbit/api exec wrangler secret put PASSWORD_PEPPER
```

---

## 5. Step 4 — Provision Team User Accounts

Run from repo root (**no-echo password prompt** — never pass passwords as CLI arguments):

```bash
# If PASSWORD_PEPPER is enabled on the Worker, export it in your local shell session first
pnpm run user:sql shahjabir "Shah Jabir" admin
```

Execute the generated SQL against remote D1:

```bash
npx wrangler d1 execute bytesbit-vault-db --remote --config apps/api/wrangler.jsonc --command "<GENERATED_SQL>"
```

Repeat for `emranhossainx1` (`member` or `admin`).

---

## 6. Step 5 — Compile & Sync Private Obsidian Notes

```bash
# 1. Compiles & sanitizes D:\Note\CTF-Guide -> .private-vault/ (gitignored)
pnpm run vault:build

# 2. Uploads via atomic deletion-aware snapshot sync (/start -> /chunk -> /publish)
VAULT_SYNC_URL="https://bytesbit.tech/api/vault/sync" \
VAULT_SYNC_TOKEN="<YOUR_SECRET>" \
pnpm run vault:push
```

> Override the vault folder path with `CTF_GUIDE_DIR=/path/to/CTF-Guide pnpm run vault:build`.

---

## 7. Step 6 — Enable Automated GitHub Actions Deploys

Add these two repository secrets in **GitHub → Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_API_TOKEN` — Minimum scopes: **Account: Workers Scripts Edit**, **Account: Cloudflare Pages Edit**, **Account: D1 Edit** (if running migrations in CI)
- `CLOUDFLARE_ACCOUNT_ID`

Once ready to automate deployments, add a deployment workflow in `.github/workflows/deploy.yml` targeting `@bytesbit/api`, `@bytesbit/web`, and `@bytesbit/admin` (plus `ctf-*` when ready).

---

## 8. Step 7 — Frontend API Base URL & Routing

- If `bytesbit.tech/api/*` is routed to `@bytesbit/api` via a **Cloudflare Workers Route** (`bytesbit.tech/api/*` & `admin.bytesbit.tech/api/*`), keep `NUXT_PUBLIC_API_BASE` empty so cookies stay strictly first-party (`SameSite=Lax`).
- **Strongly recommended:** use first-party `/api/*` routing rather than cross-domain `api.bytesbit.tech` so `HttpOnly; SameSite=Lax` cookies work cleanly in all browsers.

---

## 9. Step 8 — Post-Deploy Checks

- [ ] Verify `GET https://bytesbit.tech/api/health` returns `{ ok: true, status: "healthy" }`.
- [ ] Verify `GET https://bytesbit.tech/api/vault/index` returns `401` with `Cache-Control: private, no-store`.
- [ ] Verify `/login`, `/vault`, and `/vault/<slug>` work with valid credentials.
- [ ] Verify `admin.bytesbit.tech` rejects `member` accounts and loads correctly for `admin` accounts.
- [ ] Verify `https://bytesbit.tech/robots.txt` and `https://bytesbit.tech/sitemap.xml`.
- [ ] Link `https://bytesbit.tech` on [CTFtime #457983](https://ctftime.org/team/457983).
- [ ] Uncomment `Strict-Transport-Security` in `apps/web/public/_headers` once HTTPS is verified on all subdomains.
