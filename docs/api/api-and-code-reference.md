# API & Code Reference

Complete request/response contracts, error codes, validation bounds, and code usage examples for **`@bytesbit/api`**, **`@bytesbit/ctf-api`**, and internal `@bytesbit/*` packages.

---

## 1. Base URLs & Common Conventions

| Service             | Local Dev URL           | Production Recommended Route                                                    |
| ------------------- | ----------------------- | ------------------------------------------------------------------------------- |
| `@bytesbit/api`     | `http://127.0.0.1:8787` | `bytesbit.tech/api/*` & `admin.bytesbit.tech/api/*` (first-party Workers route) |
| `@bytesbit/ctf-api` | `http://127.0.0.1:8788` | `ctf.bytesbit.tech/api/ctf/*`                                                   |

### Common Headers

- **Request ID:** Every response includes `x-request-id` (echoed from request or generated via `crypto.randomUUID()`).
- **Private Cache Control** (on `/api/auth/*`, `/api/vault/*`, `/api/admin/*`):
  - `Cache-Control: private, no-store, max-age=0`
  - `Pragma: no-cache`
  - `Vary: Cookie`
- **CSRF Protection:** All `POST`, `PUT`, `PATCH`, `DELETE` requests with an `Origin` header must match the allowed origins (`https://bytesbit.tech`, `https://www.bytesbit.tech`, `https://admin.bytesbit.tech`, `http://localhost:3000`, `http://127.0.0.1:3000`, `http://localhost:3001`, `http://127.0.0.1:3001`, or same origin).
- **Session Cookie:** `bb_vault_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=604800`, `Secure` on HTTPS / `x-forwarded-proto: https`).

### Standard Error Envelope

```json
{
  "ok": false,
  "error": "Human-readable error message"
}
```

| Status | Meaning                                                                                   |
| ------ | ----------------------------------------------------------------------------------------- |
| `400`  | Malformed JSON or Zod validation failure                                                  |
| `401`  | Missing, expired, revoked, or invalid session cookie / Bearer sync token                  |
| `403`  | Cross-site `Origin` blocked (CSRF) or insufficient role (`member` calling `/api/admin/*`) |
| `404`  | Route, competition, note, or staging snapshot not found                                   |
| `409`  | Snapshot conflict (not in `staging` state or `stagedCount !== expectedCount`)             |
| `413`  | Request body exceeds max byte limit (`4 KB` login, `5 MB` sync chunk)                     |
| `429`  | Login rate limit exceeded (8 attempts per IP+user or 20 per user / 10 min)                |
| `500`  | Unhandled server error (includes `requestId`)                                             |
| `501`  | Scaffolded endpoint not yet enabled (`/api/ctf/submissions`)                              |
| `502`  | Upstream CTFtime API unreachable                                                          |
| `503`  | Required Cloudflare binding (`DB`, `VAULT_BUCKET`, `SESSION_KV`, secret) unavailable      |

---

## 2. Main API (`@bytesbit/api`)

### 2.1 Public Endpoints

#### `GET /api/health`

```json
{
  "ok": true,
  "status": "healthy",
  "timestamp": "2026-12-23T16:45:00.000Z"
}
```

#### `GET /api/team`

Returns public team metadata from `apps/api/src/data/team.json` (`TeamProfile`).

#### `GET /api/ctftime/team`

Proxies `https://ctftime.org/api/v1/teams/457983/` (5s timeout).

```json
{
  "ok": true,
  "team": {
    "id": 457983,
    "name": "Bit Bytes",
    "alias": "Bit Bytes",
    "country": "BD",
    "academic": false,
    "url": "https://ctftime.org/team/457983",
    "rating": {}
  }
}
```

---

### 2.2 Authentication Endpoints (`/api/auth/*`)

#### `POST /api/auth/login`

- **Max body:** `4 KB`
- **Schema (`loginSchema`):** `{ username: /^[a-z0-9._-]{2,40}$/, password: string (1–256) }`
- **Success (`200` + `Set-Cookie: bb_vault_session=...`):**

```json
{
  "ok": true,
  "user": {
    "id": "uuid",
    "username": "shahjabir",
    "displayName": "Shah Jabir",
    "role": "admin"
  }
}
```

- **Failure:** `400`, `401` (uniform timing via `dummyVerifyPassword`), `403` (CSRF), `413`, `429` (rate limit).

#### `POST /api/auth/logout`

Deletes KV session key, logs `logout` audit event, clears cookie.

```json
{ "ok": true }
```

#### `GET /api/auth/me`

Revalidates live `is_active`, `role`, and `session_version` in D1.

```json
{
  "ok": true,
  "user": {
    "id": "uuid",
    "username": "shahjabir",
    "displayName": "Shah Jabir",
    "role": "admin"
  }
}
```

#### `POST /api/auth/revoke-all`

- **Auth:** Session cookie (`userId` optional — defaults to caller; revoking another user requires `role === 'admin'`).
- **Schema (`revokeSessionsSchema`):** `{ userId?: uuid }`
- **Effect:** Increments `users.session_version` in D1 so all existing KV sessions become invalid immediately.

```json
{ "ok": true, "revokedUserId": "uuid" }
```

---

### 2.3 Private Vault Endpoints (`/api/vault/*`)

#### `GET /api/vault/index` _(Session Cookie Required)_

Returns the active snapshot's section tree from D1.

```json
{
  "ok": true,
  "totalNotes": 35,
  "sections": [
    {
      "key": "05-core-topics",
      "order": 5,
      "title": "Core Topics",
      "titleBn": "০৫ · কোর টপিক",
      "items": [
        {
          "slug": "05-core-topics/web",
          "title": "Web",
          "tags": ["ctf", "web"],
          "excerpt": "...",
          "readingMinutes": 4,
          "updatedAt": "2026-12-23 16:40:00"
        }
      ]
    }
  ]
}
```

#### `GET /api/vault/search?q=<query>` _(Session Cookie Required)_

- **Validation:** `q` trimmed, max `120` chars (`searchQuerySchema`). Returns up to `25` matches from active snapshot.

```json
{
  "ok": true,
  "results": [
    {
      "slug": "05-core-topics/web",
      "title": "Web",
      "section": "০৫ · কোর টপিক",
      "excerpt": "...",
      "readingMinutes": 4
    }
  ]
}
```

#### `GET /api/vault/notes/<slug>` _(Session Cookie Required)_

- Validates `isSafeSlug(slug)`.
- Verifies note belongs to `active_snapshot_id` in D1.
- Streams note JSON from private R2 and re-runs `sanitizeVaultHtml()`.
- Logs `vault_read` in `audit_logs`.

```json
{
  "ok": true,
  "note": {
    "slug": "05-core-topics/web",
    "title": "Web",
    "sectionKey": "05-core-topics",
    "sectionTitle": "Core Topics",
    "sectionTitleBn": "০৫ · কোর টপিক",
    "tags": ["ctf", "web"],
    "readingMinutes": 4,
    "wordCount": 720,
    "relPath": "05-Core-Topics/Web.md",
    "toc": [{ "depth": 2, "id": "sqli", "text": "SQLi" }],
    "html": "<h1 id=\"web\">Web</h1>...",
    "prev": null,
    "next": { "slug": "05-core-topics/crypto", "title": "Crypto" }
  }
}
```

#### Snapshot Sync Endpoints _(`Authorization: Bearer <VAULT_SYNC_TOKEN>` Required)_

1. **`POST /api/vault/sync/start`** — Body (`8 KB` max):
   ```json
   { "expectedCount": 35, "source": "CTF-Guide", "manifestHash": "sha256hex..." }
   ```
   Response: `{ "ok": true, "snapshotId": "snap_...", "expectedCount": 35 }`
2. **`POST /api/vault/sync/chunk`** — Body (`5 MB` max, `1–20` notes per batch):
   ```json
   { "snapshotId": "snap_...", "notes": [/* SyncNotePayload[] */] }
   ```
   Server sanitizes `html` and derives `snapshots/<snapshotId>/notes/<slug>.json`.
   Response: `{ "ok": true, "snapshotId": "snap_...", "uploaded": 5 }`
3. **`POST /api/vault/sync/publish`** — Body (`4 KB` max):
   ```json
   { "snapshotId": "snap_..." }
   ```
   Checks `stagedCount === expectedCount` (supports `0` for empty vault), swaps `vault_state.active_snapshot_id`, deletes obsolete D1 rows and R2 objects.
   Response: `{ "ok": true, "snapshotId": "snap_...", "activeNotes": 35, "deletedNotes": 2 }`

---

### 2.4 Admin Endpoints (`/api/admin/*` — Admin Role Required)

| Method & Path                       | Body                            | Response                                                                        |
| ----------------------------------- | ------------------------------- | ------------------------------------------------------------------------------- |
| `GET /api/admin/users`              | —                               | `{ ok: true, users: AdminUserRecord[] }` (never exposes hashes/salts)           |
| `PATCH /api/admin/users/:id/status` | `{ isActive: boolean }`         | `{ ok: true }` (also increments `session_version`; blocks self-deactivation)    |
| `PATCH /api/admin/users/:id/role`   | `{ role: "admin" \| "member" }` | `{ ok: true }` (also increments `session_version`; blocks self-demotion)        |
| `GET /api/admin/sync/status`        | —                               | `{ ok: true, activeSnapshotId, activeNotes, snapshots: VaultSnapshotRecord[] }` |
| `GET /api/admin/audit`              | —                               | `{ ok: true, logs: AuditLogEntry[] }` (latest 100 entries)                      |

---

## 3. CTF API Skeleton (`@bytesbit/ctf-api`)

| Method & Path                                | Response                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET /api/ctf/health`                        | `{ ok: true, service: "bytesbit-ctf-api", status: "scaffold", timestamp }`              |
| `GET /api/ctf/competitions`                  | `{ ok: true, competitions: [...] }` (`status != 'draft'`)                               |
| `GET /api/ctf/competitions/:slug`            | `{ ok: true, competition }` or `404`                                                    |
| `GET /api/ctf/competitions/:slug/challenges` | `{ ok: true, challenges: [...] }` (public columns only — **never returns `flag_hash`**) |
| `GET /api/ctf/competitions/:slug/scoreboard` | `{ ok: true, scoreboard: [{ team_id, team_name, score, solves, last_solve_at }] }`      |
| `POST /api/ctf/submissions`                  | `501 Not Implemented` (stubbed until participant auth & rate limits are wired)          |

---

## 4. Internal Package Usage Examples

### Using `@bytesbit/api-client`

```ts
import { createBitBytesClient } from '@bytesbit/api-client'

const client = createBitBytesClient({ baseUrl: '' }) // first-party /api/*

const { status, data } = await client.login('shahjabir', 'your-password')
if (status === 200 && data.ok) {
  const index = await client.vaultIndex()
  console.log(index.data.totalNotes)
}
```

### Using `@bytesbit/markdown`

```ts
import { sanitizeVaultHtml } from '@bytesbit/markdown'

const safeHtml = sanitizeVaultHtml('<p>Hello</p><script>alert(1)</script>')
// => '<p>Hello</p>'
```

### Using `@bytesbit/auth`

```ts
import { hashPassword, verifyPasswordWithUpgrade } from '@bytesbit/auth'

const { storedHash, saltHex } = await hashPassword('StrongPass!123', env.PASSWORD_PEPPER)
const check = await verifyPasswordWithUpgrade(
  'StrongPass!123',
  storedHash,
  saltHex,
  env.PASSWORD_PEPPER
)
// => { valid: true, needsUpgrade: false }
```

### Using `@bytesbit/schemas`

```ts
import { isSafeSlug, loginSchema } from '@bytesbit/schemas'

isSafeSlug('05-core-topics/web') // true
isSafeSlug('../etc/passwd') // false
loginSchema.safeParse({ username: 'shahjabir', password: 'secret' })
```

---

## 5. Local `curl` Smoke Tests

```bash
# Public health
curl -i http://127.0.0.1:8787/api/health

# Confirm private vault rejects unauthenticated calls with no-store header
curl -i http://127.0.0.1:8787/api/vault/index

# Login (stores HttpOnly cookie in cookies.txt)
curl -i -c cookies.txt -X POST http://127.0.0.1:8787/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"shahjabir","password":"YOUR_PASSWORD"}'

# Authenticated vault index & search
curl -b cookies.txt http://127.0.0.1:8787/api/vault/index
curl -b cookies.txt "http://127.0.0.1:8787/api/vault/search?q=web"

# Logout
curl -b cookies.txt -X POST http://127.0.0.1:8787/api/auth/logout

# CTF API skeleton health
curl -i http://127.0.0.1:8788/api/ctf/health
```
