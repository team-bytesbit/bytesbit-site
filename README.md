# BIT BYTES — Monorepo (`bytesbit.tech`)

Unified **pnpm workspaces + Turborepo** monorepo for the **Bit Bytes** CTF team (Bangladesh · [CTFtime #457983](https://ctftime.org/team/457983)).

## Architecture

```text
apps/
├── web/              # Public Nuxt 4 site + private vault reader (bytesbit.tech)
├── admin/            # Independent Nuxt 4 admin dashboard (admin.bytesbit.tech)
└── api/              # Standalone Hono Cloudflare Worker (api.bytesbit.tech) — D1, R2, KV

packages/
├── types/            # @bytesbit/types — shared domain contracts
├── schemas/          # @bytesbit/schemas — shared Zod validators & slug checks
├── markdown/         # @bytesbit/markdown — strict sanitize-html allowlist sanitizer
├── auth/             # @bytesbit/auth — Web Crypto PBKDF2-SHA256 (100k cap + pepper)
├── design-tokens/    # @bytesbit/design-tokens — colors, typography, Tailwind preset
└── api-client/       # @bytesbit/api-client — typed fetch client for web & admin

infrastructure/
└── terraform/        # Cloudflare D1, R2, KV, Pages & DNS IaC

scripts/
├── sync-content.mjs  # Compiles & sanitizes Obsidian notes -> .private-vault/ (gitignored)
├── push-vault.mjs    # Atomic snapshot sync (/start -> /chunk -> /publish)
└── create-user.mjs   # Secure no-echo interactive user provisioning SQL generator
```

> **Future Stage F apps (planned, isolated):** `apps/ctf-web`, `apps/ctf-api` (separate D1 database), and `apps/challenge-runner` (isolated container/VM host).

## Quick Start

```bash
pnpm install

# Run individual apps
pnpm run dev:api      # Hono Worker on http://127.0.0.1:8787
pnpm run dev:web      # Public Nuxt 4 site on http://localhost:3000
pnpm run dev:admin    # Admin dashboard on http://localhost:3001

# Full monorepo verification
pnpm run lint
pnpm run format:check
pnpm run typecheck
pnpm run test
pnpm run build        # Turborepo build across all apps
```

## Documentation

Full technical documentation lives in [`docs/`](docs/README.md):

- [Architecture & System Design](docs/architecture/system-design.md)
- [Features & API Reference](docs/features/features-and-api.md)
- [Security Model & Hardening](docs/security/security-model.md)
- [Cloudflare Deployment Guide](docs/deployment/cloudflare-deployment.md)
- [Local Development Guide](docs/development/local-development.md)
- [Architecture Decisions (ADR)](docs/decisions/adr-summary.md)

## Security Highlights

- **Private Vault Isolation:** Zero Obsidian notes are bundled into `apps/web/dist` or `apps/admin/dist`.
- **Stored XSS Protection:** Strict `sanitize-html` allowlist applied both at build time and server-side on sync write + read.
- **Deletion-Aware Snapshot Sync:** Atomic `start → chunk → publish` cleans up deleted/renamed notes & obsolete R2 objects only after complete upload.
- **Workers-Safe Password Hashing:** Versioned PBKDF2-SHA256 capped at Cloudflare Workers' `100,000` iteration limit + optional HMAC-SHA256 `PASSWORD_PEPPER` secret with auto-upgrade on login.
- **Immediate Session Revocation:** KV sessions revalidate live `is_active`, `role`, and `session_version` from D1 on every request; RBAC enforced server-side on `/api/admin/*`.
- **Private Cache Controls:** `Cache-Control: private, no-store, max-age=0`, `Pragma: no-cache`, and `Vary: Cookie` on all `/api/auth/*`, `/api/vault/*`, and `/api/admin/*` responses.

## Deployment Configuration (Deferred — P0.1)

Production GitHub Actions secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) are intentionally not configured yet. When ready:

1. Provision D1, R2, and KV and fill IDs in `apps/api/wrangler.jsonc`.
2. Apply migrations: `npx wrangler d1 migrations apply bytesbit-vault-db --remote --config apps/api/wrangler.jsonc`.
3. Set secrets: `VAULT_SYNC_TOKEN` and optional `PASSWORD_PEPPER` on `@bytesbit/api`.
4. Provision first admin user via `pnpm run user:sql shahjabir "Shah Jabir" admin` (no-echo prompt).
5. Compile & push vault: `pnpm run vault:build && VAULT_SYNC_TOKEN="..." pnpm run vault:push`.
6. Add `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` to GitHub Actions Secrets.
