# Security Model & Hardening

## 1. Threat Model Summary

| Threat                                         | Mitigation Implemented                                                                                                                                                                                                               | Verification                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| **Private note leakage in public build**       | Compiled notes go only to `.private-vault/` (gitignored). `/vault/**` & `/login` use `ssr: false, prerender: false`. `apps/web` has no DB/R2/KV bindings.                                                                            | Automated string scan of `apps/web/dist` and `apps/admin/dist` (`0` leaks). |
| **Stored XSS inside Obsidian Markdown**        | Strict `sanitize-html` allowlist (`@bytesbit/markdown`) applied at **build time**, **sync write**, and **note read**. Blocks `<script>`, `on*` handlers, `javascript:`/`vbscript:` URLs, `<iframe>`, `<object>`, `<embed>`, `<svg>`. | Vitest XSS regression suite in `apps/api/tests/security.test.ts`.           |
| **Stale/deleted note persistence**             | Deletion-aware snapshot sync (`start → chunk → publish`). Previous active snapshot stays intact if upload fails or count mismatches.                                                                                                 | Vitest empty-vault purge test.                                              |
| **R2 key injection / path traversal**          | Client `r2Key` is ignored; server derives `snapshots/<snapshotId>/notes/<slug>.json` from Zod-validated slug (`isSafeSlug`).                                                                                                         | Vitest slug traversal tests.                                                |
| **Auth route bypass via suffix match**         | `vaultRouter` middleware uses exact allowlist (`isSyncRoute`), never `.endsWith('/sync')`.                                                                                                                                           | Vitest test on `/api/vault/fake/sync` → `401`.                              |
| **Offline password cracking**                  | Versioned PBKDF2-SHA256 capped at Cloudflare Workers' `100,000` iteration hard limit + optional HMAC-SHA256 `PASSWORD_PEPPER` secret with auto-upgrade on login.                                                                     | Vitest hash, upgrade, pepper & >100k cap tests.                             |
| **Password exposure via shell history**        | `scripts/create-user.mjs` rejects CLI password arguments; reads via no-echo TTY prompt or piped stdin.                                                                                                                               | Script argument check.                                                      |
| **Stale/hijacked session persistence**         | Tokens are 256-bit CSPRNG hex, stored **SHA-256 hashed** in KV. Every request revalidates `is_active`, `role`, and `session_version` in D1.                                                                                          | Vitest immediate-deactivation → `401` test.                                 |
| **Brute-force & username enumeration**         | Dual KV rate limits (`ip+username`: 8 / 10 min, `username`: 20 / 10 min) + dummy PBKDF2 derivation for missing/inactive accounts.                                                                                                    | Code review in `apps/api/src/routes/auth.ts`.                               |
| **CSRF on cookie-authenticated endpoints**     | Strict `Origin` header allowlist check on all `POST`/`PUT`/`PATCH`/`DELETE` requests; `SameSite=Lax; HttpOnly; Secure` cookies (checks `x-forwarded-proto`).                                                                         | Vitest cross-site `Origin` → `403` test.                                    |
| **Shared CDN/browser caching of private data** | Middleware sets `Cache-Control: private, no-store, max-age=0`, `Pragma: no-cache`, and `Vary: Cookie` on all `/api/auth/*`, `/api/vault/*`, and `/api/admin/*` responses.                                                            | Vitest header assertions.                                                   |
| **Privilege escalation on admin API**          | Every `/api/admin/*` route enforces live D1 `role === 'admin'` server-side. Admins cannot self-deactivate or self-demote.                                                                                                            | Vitest RBAC test (member `403`, admin `200`).                               |
| **Search engine indexing of private routes**   | `robots.txt` disallows `/vault`, `/login`, `/api/`; `X-Robots-Tag: noindex, nofollow` in `_headers`; `robots: 'noindex, nofollow'` page meta; public-only `sitemap.xml`.                                                             | Inspected in `apps/web/public/` & `apps/admin/nuxt.config.ts`.              |

---

## 2. Cloudflare Workers PBKDF2 Runtime Constraint

Cloudflare's `workerd` runtime enforces a hard cap of **100,000 iterations** on `crypto.subtle` PBKDF2 (`NotSupportedError` above 100k). Node.js does **not** enforce this cap, so raising iterations to 600,000 passes locally and breaks production logins.

Our solution (`@bytesbit/auth`):

- Format: `<algo>$<iterations>$<saltHex>$<hashHex>`
- Default without pepper: `pbkdf2-sha256$100000$<salt>$<hash>`
- Recommended with secret `PASSWORD_PEPPER`: `pbkdf2-sha256-pepper$100000$<salt>$<hash>`
- Transparent auto-upgrade: when a user logs in with a legacy or unpeppered hash and `PASSWORD_PEPPER` is configured, their hash is re-computed and updated in D1 automatically.

---

## 3. Security Headers (`apps/web/public/_headers`)

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`
- `Content-Security-Policy` with `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`
- `Strict-Transport-Security` is prepared as a commented line — enable only after confirming HTTPS works cleanly on `bytesbit.tech` and all subdomains.

---

## 4. Audit Events Logged in D1 (`audit_logs`)

Never stores plaintext passwords, session tokens, or note contents. IP addresses are stored as truncated SHA-256 hashes (`16` hex chars).

- `login_success`, `login_fail`, `login_rate_limited`, `logout`
- `session_revoke_all`
- `vault_read`, `vault_sync_publish`
- `admin_user_activate`, `admin_user_deactivate`, `admin_role_change`

---

## 5. Additional Operational Security Checklist

- [ ] Confirm `github.com/team-bytesbit/ctf-roadmap` is set to **Private**.
- [ ] Enforce 2FA on GitHub Org, Cloudflare, and domain registrar accounts.
- [ ] Enable branch protection on `main` requiring CI checks (`lint`, `format:check`, `typecheck`, `test`, `build`).
- [ ] Periodically rotate `VAULT_SYNC_TOKEN` and prune old `audit_logs` rows if storage grows large.
