# Code Documentation

Developer-oriented walkthrough of every module, convention, and critical function across the **Bit Bytes** monorepo.

---

## 1. Repository Conventions

- **Package scope:** `@bytesbit/*`
- **No cross-app imports:** Apps (`apps/*`) only import from `@bytesbit/*` workspace packages (`packages/*`).
- **TypeScript strict mode:** All apps inherit `tsconfig.base.json` (`strict: true`, `moduleResolution: "bundler"`).
- **Formatting & lint:** Prettier (no semicolons, single quotes, `printWidth: 100`) and ESLint 9 flat config (`eslint.config.mjs`).
- **Security invariant:** Never store plaintext passwords, secrets, flags, or private vault content in committed code or public build outputs.

---

## 2. Shared Packages (`packages/*`)

### `@bytesbit/types` (`packages/types/src/index.ts`)

Pure TypeScript interfaces shared across `web`, `admin`, `api`, and `api-client`:

- Auth & Admin: `AuthUser`, `AdminUserRecord`, `AuditLogEntry`, `VaultSnapshotRecord`
- Team & CTFtime: `TeamMember`, `RotatingRole`, `TeamProfile`, `CtfTimeTeamResponse`
- Private Vault: `VaultTocItem`, `VaultNoteListItem`, `VaultSection`, `VaultNote`

### `@bytesbit/schemas` (`packages/schemas/src/index.ts`)

Zod v4 validators and path-safety utilities shared by API routes and tests:

- `slugifySegment(str)` — Converts filenames to URL-safe Latin/Bangla slugs.
- `isSafeSlug(slug)` — Rejects `..`, `\`, `\0`, leading/trailing `/`, and double slashes (`//`).
- Request schemas & bounds:
  - `loginSchema` (`MAX_LOGIN_BODY_BYTES = 4 KB`)
  - `searchQuerySchema` (`MAX_SEARCH_QUERY_LEN = 120`)
  - `revokeSessionsSchema`, `adminUpdateStatusSchema`, `adminUpdateRoleSchema`
  - `syncStartSchema`, `syncChunkSchema` (`MAX_NOTES_PER_BATCH = 20`, `MAX_NOTE_HTML_BYTES = 512 KB`, `MAX_SYNC_BODY_BYTES = 5 MB`), `syncPublishSchema`

### `@bytesbit/markdown` (`packages/markdown/src/index.ts`)

- `sanitizeVaultHtml(dirtyHtml)` — Wraps `sanitize-html` with an explicit tag/attribute/class/scheme allowlist.
  - Preserves: headings with `id`, paragraphs, lists, GFM task checkboxes (forced `disabled`), tables, `pre`/`code` with `hljs*`/`language-*` classes, `.ctf-callout*` blocks, safe `/vault/*` & `https://` links (external links forced `target="_blank" rel="noopener noreferrer nofollow"`).
  - Drops: `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`, event handlers (`on*`), `javascript:`/`vbscript:`/`data:` URLs.

### `@bytesbit/auth` (`packages/auth/src/index.ts`)

Web Crypto API helpers safe in **both** Node.js 22+ and Cloudflare Workers:

- `SESSION_COOKIE_NAME = 'bb_vault_session'`
- `MAX_WORKERS_PBKDF2_ITERATIONS = 100_000` (enforces `workerd` hard cap!)
- `generateSessionToken()` — 32 random bytes (`crypto.getRandomValues`) hex-encoded.
- `sha256Hex(input)` — SHA-256 hex digest (used for KV session keys, IP hashes, and flag hashes).
- `hashPassword(password, pepper?, iterations?)` — Returns versioned `algo$iterations$saltHex$hashHex` (`pbkdf2-sha256` or `pbkdf2-sha256-pepper` via HMAC-SHA256).
- `verifyPasswordWithUpgrade(password, storedHash, fallbackSaltHex, pepper?)` — Constant-time verification returning `{ valid, needsUpgrade }`.
- `dummyVerifyPassword(password, pepper?)` — Equalizes response timing for unknown/inactive accounts.
- `timingSafeEqualBytes(a, b)` / `timingSafeEqualString(a, b)` — Constant-time comparison helpers.

### `@bytesbit/design-tokens` (`packages/design-tokens/src/`)

- `index.ts` — Exported `colors` (`#000000`, `#FF1E27`, `#B80F18`, `#4B1D21`, `#F5F5F4`, `#8E8E93`, `#22C55E`) and `fonts` (`Space Grotesk`, `Hind Siliguri`, `JetBrains Mono`).
- `tailwind-preset.ts` — Exports `bytesbitTailwindTheme` consumed by `apps/web`, `apps/admin`, and `apps/ctf-web`.

### `@bytesbit/api-client` (`packages/api-client/src/index.ts`)

- `createBitBytesClient({ baseUrl })` — Typed `fetch` wrapper with `credentials: 'include'` covering health, auth (`me`, `login`, `logout`, `revokeAll`), vault (`vaultIndex`, `vaultSearch`, `vaultNote`), and admin (`adminUsers`, `adminSetUserStatus`, `adminSetUserRole`, `adminSyncStatus`, `adminAudit`).

---

## 3. Standalone Main API (`apps/api/`)

| File                     | Responsibility                                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.ts`           | Cloudflare Worker entrypoint (`export default { fetch: apiApp.fetch }`)                                                                                                                       |
| `src/app.ts`             | Hono app (`basePath('/api')`), CORS allowlist, request IDs, structured JSON error handler, `/health`, `/team`, `/ctftime/team`, mounts `/auth`, `/vault`, `/admin`                            |
| `src/routes/auth.ts`     | `POST /login`, `POST /logout`, `POST /revoke-all`, `GET /me`; CSRF Origin guard, dual KV rate limits, live D1 `resolveSessionUser`, transparent hash upgrade, `no-store` headers              |
| `src/routes/vault.ts`    | Snapshot sync (`POST /sync/start`, `/chunk`, `/publish`) with Bearer token auth + exact path allowlist (`isSyncRoute`), authenticated `GET /index`, `/search`, `/notes/*`, admin `GET /audit` |
| `src/routes/admin.ts`    | Admin-only RBAC routes (`GET /users`, `PATCH /users/:id/status`, `PATCH /users/:id/role`, `GET /sync/status`, `GET /audit`); blocks self-deactivation & self-demotion                         |
| `src/types/hono.ts`      | Minimal structural interfaces for `D1DatabaseLike`, `R2BucketLike`, `KVNamespaceLike`, `AppBindings`, `AppVariables`                                                                          |
| `src/utils/ctftime.ts`   | 5-second timeout fetch wrapper for CTFtime API v1                                                                                                                                             |
| `migrations/*.sql`       | `0001_init.sql` (base schema) & `0002_security_and_snapshots.sql` (session versioning + snapshots)                                                                                            |
| `tests/security.test.ts` | 10 Vitest unit & integration tests using in-memory D1/R2/KV mocks                                                                                                                             |

---

## 4. Public Website & Private Vault (`apps/web/`)

- **Composables:**
  - `app/composables/useAuth.ts` — Wraps `@bytesbit/api-client` with Nuxt `useState` (`user`, `checked`, `loading`).
  - `app/composables/useReveal.ts` — GSAP + `ScrollTrigger` reveals wrapped in `gsap.context()` + `gsap.matchMedia()` (`prefers-reduced-motion` safe) with automatic cleanup on unmount.
- **Route Middleware:**
  - `app/middleware/auth.ts` — Client-side guard redirecting unauthenticated `/vault/**` navigation to `/login?redirect=...`.
- **Key Components:**
  - `app/components/HeroScene.client.vue` — Dynamically imported Three.js wireframe core + sparse node lattice with WebGL fallback, `IntersectionObserver` pause, `visibilitychange` pause, low-power DPR cap, and full GPU disposal.
  - `app/components/SiteHeader.vue` — Sticky tactical nav with `logo.svg`, `aria-current="page"`, mobile drawer, and vault lock indicator dot.
  - `app/components/SiteFooter.vue` — Brand lockup, contact links, timezone footer.
- **Private Vault Pages (`ssr: false, prerender: false`):**
  - `app/pages/login.vue`, `app/pages/vault/index.vue`, `app/pages/vault/[...slug].vue` (includes dynamic copy-code buttons on `<pre>` blocks).
- **SEO & Privacy Files:**
  - `public/robots.txt`, `public/_headers`, `server/routes/sitemap.xml.ts`.

---

## 5. Admin Dashboard (`apps/admin/`)

Client-rendered (`ssr: false`, `noindex, nofollow`) Nuxt 4 app:

- `app/composables/useAdminAuth.ts` — Enforces `role === 'admin'` client-side (backed by server-side RBAC in `apps/api/src/routes/admin.ts`).
- `app/middleware/admin.ts` — Redirects unauthenticated or non-admin users to `/login`.
- `app/pages/login.vue` & `app/pages/index.vue` — Account table (activate/disable, toggle role, revoke sessions), snapshot monitor, audit log feed.

---

## 6. Isolated CTF Platform Skeleton (`apps/ctf-api/` & `apps/ctf-web/`)

- See [CTF Platform Structure](../features/ctf-platform.md) for schema, endpoints, and security boundaries.
- Uses a **separate D1 database** (`bytesbit-ctf-db`) so competition data never mixes with team/vault data.

---

## 7. Automation Scripts (`scripts/`)

| Script                     | Purpose                                                                                                                                                                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/sync-content.mjs` | Reads `D:\Note\CTF-Guide` (or `CTF_GUIDE_DIR`), resolves `[[WikiLinks]]` → `/vault/...`, renders Obsidian callouts, runs `sanitize-html`, checks duplicate slugs, computes SHA-256 `manifestHash`, writes `.private-vault/` (gitignored) |
| `scripts/push-vault.mjs`   | Pushes `.private-vault/bundle.json` to `POST /api/vault/sync/{start,chunk,publish}` with Bearer `VAULT_SYNC_TOKEN`; aborts safely on error preserving the active snapshot                                                                |
| `scripts/create-user.mjs`  | Reads password via hidden TTY prompt or piped stdin (rejects CLI password args), generates versioned PBKDF2-SHA256 SQL `INSERT` (supports `PASSWORD_PEPPER`)                                                                             |
