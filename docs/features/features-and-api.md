# Features & API Reference

## 1. Public Website (`apps/web` — `bytesbit.tech`)

Inspired by the sharp monochrome + crimson tactical aesthetic of Hackratic, implemented as a **multi-page Nuxt 4** site with **Bit Bytes** branding (`BRAND.md`).

| Route          | Rendering                  | Features                                                                                                                                                                                                                            |
| -------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`            | Prerendered                | Full-screen hero with lazy client-only Three.js wireframe lattice (`HeroScene.client.vue`), subtle glitch wordmark, GSAP entrance & ScrollTrigger reveals (`useReveal.ts`), directory grid, **BYTE-0** mascot & logo mark spotlight |
| `/about`       | Prerendered                | Team mission, Bangla tagline, ethics & legal disclaimer, private vault overview, BYTE-0 badge                                                                                                                                       |
| `/members`     | Prerendered                | `#01` `shahjabir`, `#02` `emranhossainx1`, `#03` `OPEN_SLOT`, rotating 3-month team roles                                                                                                                                           |
| `/resources`   | Prerendered                | Searchable, category-filterable **Public Knowledge & Resource Hub** (strictly public platforms/tools/cheatsheets)                                                                                                                   |
| `/writeups`    | Prerendered                | Public post-CTF writeups archive (honest empty state until competitions conclude)                                                                                                                                                   |
| `/stats`       | Prerendered + Client Fetch | Live CTFtime `#457983` stats via `/api/ctftime/team`; displays `—` / `API UNAVAILABLE` / `NO SCORE RECORDED YET` rather than fake `0.000`                                                                                           |
| `/events`      | Prerendered                | Competition archive & disclosure status                                                                                                                                                                                             |
| `/contact`     | Prerendered                | Email (`team@bytesbit.tech`), GitHub (`team-bytesbit`), CTFtime links                                                                                                                                                               |
| `/sitemap.xml` | Server Route               | Public-only XML sitemap (excludes `/vault`, `/login`, `/api/*`)                                                                                                                                                                     |
| `/robots.txt`  | Static                     | Blocks indexing of `/vault`, `/login`, and `/api/`                                                                                                                                                                                  |

### Private Vault Routes (`apps/web` — `ssr: false, prerender: false`)

| Route              | Access                                  | Features                                                                                                                          |
| ------------------ | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `/login`           | Public (`noindex, nofollow`)            | Provisioned-account login form (no open signup), `aria-live` errors, CSRF-protected cookie auth                                   |
| `/vault`           | **Auth Required** (`noindex, nofollow`) | Private Obsidian vault index from D1, debounced full-text search (Bangla/English), sign-out                                       |
| `/vault/[...slug]` | **Auth Required** (`noindex, nofollow`) | Note reader streaming sanitized HTML from private R2, sidebar navigation, right TOC, tags, prev/next links, **copy-code buttons** |

---

## 2. Admin Dashboard (`apps/admin` — `admin.bytesbit.tech`)

Independent client-rendered (`ssr: false`) Nuxt 4 application with `noindex, nofollow` and strict backend RBAC.

- **`/login`** — Admin-only sign-in (non-admin accounts are signed out immediately with `"Admin role required."`).
- **`/`** — Control panel featuring:
  - KPI strip: total vault users, active note count, active snapshot ID
  - **Team Accounts table:** Enable/disable accounts, toggle `admin`/`member` role, **revoke all active sessions** (bumps `session_version` in D1)
  - **Recent Snapshots:** State (`staging`/`active`/`superseded`/`failed`), uploaded/expected note counts, timestamps
  - **Audit Log:** Latest 100 security & vault events

---

## 3. Standalone Backend API (`apps/api` — Hono Cloudflare Worker)

All `/api/auth/*`, `/api/vault/*`, and `/api/admin/*` responses return:
`Cache-Control: private, no-store, max-age=0`, `Pragma: no-cache`, `Vary: Cookie`.

### Public Endpoints

| Method & Path           | Description                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `GET /api/health`       | Minimal health check (`{ ok, status, timestamp }`) — exposes no internal binding topology |
| `GET /api/team`         | Returns public team roster from `apps/api/src/data/team.json`                             |
| `GET /api/ctftime/team` | CORS-safe proxy to CTFtime API v1 (`/api/v1/teams/457983/`)                               |

### Authentication Endpoints (`/api/auth/*`)

| Method & Path               | Auth                       | Description                                                                                                             |
| --------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/login`      | Public + CSRF + Rate Limit | Zod-validated login, dual KV rate limits, dummy PBKDF2 verify, transparent hash upgrade, sets `HttpOnly` session cookie |
| `POST /api/auth/logout`     | Cookie + CSRF              | Deletes KV session key, logs audit event, clears cookie                                                                 |
| `POST /api/auth/revoke-all` | Cookie + CSRF              | Increments `session_version` in D1 (self or admin revoking any `userId`)                                                |
| `GET /api/auth/me`          | Cookie                     | Revalidates `is_active`, `role`, and `session_version` against D1                                                       |

### Private Vault Endpoints (`/api/vault/*`)

| Method & Path                  | Auth                      | Description                                                                                         |
| ------------------------------ | ------------------------- | --------------------------------------------------------------------------------------------------- |
| `GET /api/vault/index`         | Session Cookie            | Returns active-snapshot section tree & stats from D1                                                |
| `GET /api/vault/search?q=`     | Session Cookie            | Bounded Zod-validated search over active snapshot metadata in D1                                    |
| `GET /api/vault/notes/*`       | Session Cookie            | Validates slug, fetches R2 object, re-sanitizes HTML, logs `vault_read`                             |
| `POST /api/vault/sync/start`   | `Bearer VAULT_SYNC_TOKEN` | Creates staged snapshot in D1 (`expectedCount >= 0`, supports empty vault)                          |
| `POST /api/vault/sync/chunk`   | `Bearer VAULT_SYNC_TOKEN` | Validates batch (Zod + 5 MB cap), sanitizes HTML, writes to R2 under server-derived key             |
| `POST /api/vault/sync/publish` | `Bearer VAULT_SYNC_TOKEN` | Verifies completeness, atomically flips `active_snapshot_id`, deletes obsolete D1 rows & R2 objects |
| `GET /api/vault/audit`         | Admin Cookie              | Returns latest 50 audit entries                                                                     |

### Admin Endpoints (`/api/admin/*` — Admin Role Enforced Server-Side)

| Method & Path                       | Description                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `GET /api/admin/users`              | Lists all vault users (`hash_algo`, `session_version`, `is_active`, `role` — never hashes/salts!) |
| `PATCH /api/admin/users/:id/status` | Activates/deactivates user and bumps `session_version` (blocks self-deactivation)                 |
| `PATCH /api/admin/users/:id/role`   | Changes user role (`admin`/`member`) and bumps `session_version` (blocks self-demotion)           |
| `GET /api/admin/sync/status`        | Returns active snapshot pointer, active note count, and last 20 snapshots                         |
| `GET /api/admin/audit`              | Returns latest 100 audit records                                                                  |

---

## 4. Brand & Design System Assets

- Documented in [../../BRAND.md](../../BRAND.md).
- Mascot: **BYTE-0** (`apps/web/public/images/mascot.jpg`, `ip-as-logo` 3-color spec: `#F4F2EE`, `#141316`, `#4B1D21`).
- Geometric mark: `apps/web/public/logo.svg`, wordmark: `apps/web/public/logo-wordmark.svg`, favicon: `apps/web/public/favicon.svg`.
- Design tokens: `@bytesbit/design-tokens` (`#000000` canvas, `#FF1E27` Signal Crimson, `#F5F5F4` Bone White, `Space Grotesk` / `Hind Siliguri` / `JetBrains Mono`).
