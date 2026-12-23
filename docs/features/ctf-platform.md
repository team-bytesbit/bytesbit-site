# CTF Platform Skeleton (`ctf.bytesbit.tech`)

Basic, isolated **Jeopardy-style CTF** foundation inside the monorepo. Ready to extend incrementally without coupling to the public team website or private Obsidian vault.

---

## 1. Applications

| App             | Package             | Dev Port | Purpose                                                                              |
| --------------- | ------------------- | -------- | ------------------------------------------------------------------------------------ |
| `apps/ctf-api/` | `@bytesbit/ctf-api` | `8788`   | Standalone Hono Cloudflare Worker with its **own D1 database** (`bytesbit-ctf-db`)   |
| `apps/ctf-web/` | `@bytesbit/ctf-web` | `3002`   | Standalone Nuxt 4 participant frontend (competitions, challenges, scoreboard, rules) |

---

## 2. Database Schema (`apps/ctf-api/migrations/0001_ctf_init.sql`)

- `competitions` — Slug, title, format (`jeopardy`), start/end timestamps, status (`draft` | `upcoming` | `live` | `ended`)
- `ctf_teams` — Participating competition teams
- `ctf_users` — Participant accounts (separate from team vault `users`!)
- `challenges` — Category, difficulty, points, description, `flag_hash` (**SHA-256 hashed, never plaintext!**), `is_published`
- `hints` — Optional challenge hints with point cost
- `submissions` — Flag attempt log (`is_correct`, `submitted_at`)
- `solves` — Unique `(competition_id, team_id, challenge_id)` solve records
- `announcements` — Competition announcements

---

## 3. Initial API Routes (`apps/ctf-api/`)

| Method & Path                                | Status       | Description                                                   |
| -------------------------------------------- | ------------ | ------------------------------------------------------------- |
| `GET /api/ctf/health`                        | Live         | Minimal service health check                                  |
| `GET /api/ctf/competitions`                  | Live         | Lists public competitions (`status != 'draft'`)               |
| `GET /api/ctf/competitions/:slug`            | Live         | Single competition details                                    |
| `GET /api/ctf/competitions/:slug/challenges` | Live         | Published challenges (**explicitly omits `flag_hash`**)       |
| `GET /api/ctf/competitions/:slug/scoreboard` | Live         | Aggregated team scoreboard ordered by points & earliest solve |
| `POST /api/ctf/submissions`                  | Stub (`501`) | Placeholder for authenticated, rate-limited flag submission   |

---

## 4. Critical Security Invariants

1. **Separate D1 database:** Never share tables between `bytesbit-vault-db` and `bytesbit-ctf-db`.
2. **Never expose flags:** SQL queries on challenge routes explicitly select public columns only (never `flag_hash`).
3. **Future dynamic challenges:** Any per-team container workloads must run in a separate isolated `apps/challenge-runner` host (VM/container sandbox), never inside Cloudflare Workers.

## 5. Planned Next Features

- Participant auth (register/login/logout + KV sessions)
- Team creation & invite tokens
- Flag submission verification (SHA-256 + `timingSafeEqualString` + per-team rate limit + timing window check)
- Dynamic scoring & first-blood tracking
- Challenge file attachments (dedicated private R2 bucket)
- CTF organizer admin interface
