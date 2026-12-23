# Architecture & System Design

## 1. High-Level Overview

Bit Bytes runs as a **pnpm workspaces + Turborepo** monorepo separating public web presence, administrative operations, and backend API/storage concerns into **independently deployable Cloudflare apps**.

```mermaid
flowchart TB
    subgraph Users["Users"]
        Public["Public Visitors"]
        Team["Authenticated Team Members"]
        Admin["Team Admins"]
        CLI["Vault Sync CLI / CI"]
    end

    subgraph Edge["Cloudflare Edge"]
        Web["apps/web\nNuxt 4 · bytesbit.tech\n(Cloudflare Pages)"]
        AdminApp["apps/admin\nNuxt 4 · admin.bytesbit.tech\n(Cloudflare Pages)"]
        API["apps/api\nHono Worker · api.bytesbit.tech\n(Cloudflare Workers)"]
    end

    subgraph Storage["Cloudflare Storage (Owned by apps/api)"]
        D1["D1 SQLite (DB)\nusers, notes_meta,\nvault_snapshots, audit_logs"]
        R2["R2 Private Bucket (VAULT_BUCKET)\nsnapshots/<id>/notes/<slug>.json"]
        KV["Workers KV (SESSION_KV)\nsession:<sha256>, rate limits"]
    end

    subgraph External["External APIs"]
        CTFtime["CTFtime API v1\nTeam #457983"]
    end

    Public --> Web
    Team --> Web
    Admin --> AdminApp
    Web -->|"@bytesbit/api-client"| API
    AdminApp -->|"@bytesbit/api-client"| API
    CLI -->|"Bearer VAULT_SYNC_TOKEN"| API
    API --> D1
    API --> R2
    API --> KV
    API -->|"CORS-safe proxy"| CTFtime
```

---

## 2. Monorepo Directory Structure

```text
bytesbit/
├── apps/
│   ├── web/                    # @bytesbit/web — Nuxt 4 public site + private vault reader
│   │   ├── app/                # Nuxt 4 app/ directory (pages, components, composables, middleware, assets)
│   │   ├── public/             # Static assets (logo.svg, favicon.svg, robots.txt, _headers, mascot.jpg)
│   │   ├── server/routes/      # Public XML sitemap route (sitemap.xml.ts)
│   │   ├── shared/data/        # Public team.json
│   │   ├── nuxt.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   ├── admin/                  # @bytesbit/admin — Nuxt 4 RBAC admin dashboard (SPA, noindex)
│   │   ├── app/                # Login, dashboard, user mgmt, snapshot status, audit logs
│   │   ├── nuxt.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   └── api/                    # @bytesbit/api — Standalone Hono Cloudflare Worker
│       ├── migrations/         # D1 SQLite migrations (0001_init.sql, 0002_security_and_snapshots.sql)
│       ├── src/
│       │   ├── data/           # team.json
│       │   ├── routes/         # auth.ts, vault.ts, admin.ts
│       │   ├── types/          # hono.ts (D1/R2/KV binding interfaces)
│       │   ├── utils/          # ctftime.ts
│       │   ├── app.ts          # Hono app assembly, CORS, logger, health, error handler
│       │   └── index.ts        # Worker entrypoint ({ fetch: apiApp.fetch })
│       ├── tests/              # Vitest security, XSS, RBAC, and snapshot sync tests
│       ├── wrangler.jsonc
│       ├── vitest.config.ts
│       └── package.json
│
├── packages/
│   ├── types/                  # @bytesbit/types — Shared TypeScript domain interfaces
│   ├── schemas/                # @bytesbit/schemas — Shared Zod validators & slug safety helpers
│   ├── markdown/               # @bytesbit/markdown — Strict sanitize-html allowlist sanitizer
│   ├── auth/                   # @bytesbit/auth — Web Crypto PBKDF2-SHA256, pepper, timing-safe compare
│   ├── design-tokens/          # @bytesbit/design-tokens — Brand colors, fonts & Tailwind preset
│   └── api-client/             # @bytesbit/api-client — Typed fetch client for web & admin
│
├── infrastructure/
│   └── terraform/              # Cloudflare D1, R2, KV, Pages & DNS IaC
│
├── scripts/
│   ├── sync-content.mjs        # Obsidian Markdown compiler + sanitizer -> .private-vault/
│   ├── push-vault.mjs          # Atomic deletion-aware snapshot uploader
│   └── create-user.mjs         # No-echo interactive PBKDF2 SQL user generator
│
├── docs/                       # Project documentation
├── .github/workflows/          # ci.yml (deployment workflow deferred until launch)
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
└── eslint.config.mjs
```

---

## 3. Dependency Graph

```mermaid
flowchart LR
    web["@bytesbit/web"] --> apiClient["@bytesbit/api-client"]
    web --> tokens["@bytesbit/design-tokens"]
    web --> types["@bytesbit/types"]

    admin["@bytesbit/admin"] --> apiClient
    admin --> tokens
    admin --> types

    apiClient --> types

    api["@bytesbit/api"] --> auth["@bytesbit/auth"]
    api --> markdown["@bytesbit/markdown"]
    api --> schemas["@bytesbit/schemas"]
    api --> types
```

- **Zero cross-application imports:** `apps/web`, `apps/admin`, and `apps/api` never import files from one another directly.
- **Direct TS/ESM workspace exports:** Shared packages export `./src/index.ts` directly for zero-stale-artifact development with Nuxt, Vite, Wrangler, and Vitest.

---

## 4. Database & Storage Ownership

Only **`@bytesbit/api`** owns and binds D1, R2, and KV:

### D1 Relational Schema (`bytesbit-vault-db`)

- **`users`**: `id` (PK), `username` (UNIQUE), `display_name`, `role` (`admin` | `member`), `password_hash`, `password_salt`, `hash_algo`, `session_version`, `is_active`, `created_at`, `updated_at`
- **`notes_meta`**: `slug` (PK), `r2_key` (UNIQUE), `title`, `section_key`, `section_title`, `section_title_bn`, `tags_json`, `excerpt`, `reading_minutes`, `word_count`, `rel_path`, `sort_order`, `snapshot_id`, `updated_at`
- **`vault_snapshots`**: `id` (PK), `state` (`staging` | `active` | `superseded` | `failed`), `expected_count`, `uploaded_count`, `source`, `manifest_hash`, `created_at`, `published_at`
- **`vault_state`**: `key` (PK), `value`, `updated_at` (stores `active_snapshot_id` for atomic swap)
- **`audit_logs`**: `id` (PK), `user_id`, `action`, `target`, `ip_hash`, `created_at`

### R2 Object Storage (`bytesbit-private-vault`)

- Private bucket with **no public access** and no `r2.dev` domain.
- Objects keyed strictly server-side as `snapshots/<snapshotId>/notes/<slug>.json`.
- Obsolete objects from superseded snapshots are deleted **only after** the new snapshot publishes cleanly in D1.

### KV Namespace (`SESSION_KV`)

- `session:<sha256(token)>` → `{ userId, sessionVersion, expiresAt }` (TTL: 7 days).
- `ratelimit:login:ipuser:<sha256(ip:username)>` → attempt counter (TTL: 10 min).
- `ratelimit:login:user:<sha256(username)>` → attempt counter (TTL: 10 min).

---

## 5. Private Vault Sync Sequence

```mermaid
sequenceDiagram
    actor Author as Team Member
    participant Obs as Obsidian (D:\Note\CTF-Guide)
    participant Build as scripts/sync-content.mjs
    participant Push as scripts/push-vault.mjs
    participant API as apps/api (Hono Worker)
    participant D1 as Cloudflare D1
    participant R2 as Cloudflare R2

    Author->>Obs: Edit / rename / delete .md notes
    Author->>Build: pnpm run vault:build
    Build->>Build: Transform [[WikiLinks]] + callouts + sanitize-html
    Build-->>Author: .private-vault/bundle.json (gitignored)
    Author->>Push: VAULT_SYNC_TOKEN=... pnpm run vault:push
    Push->>API: POST /api/vault/sync/start (expectedCount, manifestHash)
    API->>D1: INSERT vault_snapshots (state='staging')
    loop Batches of 5 notes
        Push->>API: POST /api/vault/sync/chunk (snapshotId, notes[])
        API->>API: Re-sanitize HTML & derive server r2_key
        API->>R2: PUT snapshots/<id>/notes/<slug>.json
        API->>D1: Upsert notes_meta (snapshot_id) + increment count
    end
    Push->>API: POST /api/vault/sync/publish (snapshotId)
    API->>D1: Verify count == expectedCount
    API->>D1: Atomic flip active_snapshot_id & delete stale notes_meta
    API->>R2: Delete obsolete R2 objects
    API-->>Push: { ok: true, activeNotes, deletedNotes }
```

---

## 6. Future Ecosystem Isolation (Stage F — Planned)

When ready to build the competition platform, add separate apps without coupling to the team website or team DB:

- `apps/ctf-web` — Nuxt 4 participant frontend (`ctf.bytesbit.tech`)
- `apps/ctf-api` — Separate Hono Worker with its **own D1 database** (competitions, challenges, flags, submissions, scoreboard)
- `apps/challenge-runner` — Isolated VM/container infrastructure for dynamic challenges (never run untrusted code in Cloudflare Workers)
