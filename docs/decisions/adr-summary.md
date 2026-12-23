# Architecture Decisions (ADR Summary)

Concise record of the key architectural and security decisions made in this monorepo.

---

### ADR-01: Nuxt 4 over Astro

- **Decision:** Build `apps/web` and `apps/admin` with **Nuxt 4 + Vue 3 + Tailwind CSS**.
- **Rationale:** Matches team preference and provides seamless Vue reactivity for authenticated vault reading, live search, filtering, and admin workflows while still prerendering public pages (`16` static routes in `< 1s`).

### ADR-02: Separate `apps/api` Hono Cloudflare Worker

- **Decision:** Extract Hono from Nuxt/Nitro into standalone `apps/api` (`@bytesbit/api`) rather than keeping server routes inside `apps/web`.
- **Rationale:** Decouples backend business logic, D1/R2/KV bindings, migrations, and security tests from frontend deploys. Allows `apps/web`, `apps/admin`, and future apps to share one typed API via `@bytesbit/api-client`.

### ADR-03: pnpm Workspaces + Turborepo

- **Decision:** Use pnpm workspaces + Turborepo with direct TypeScript/ESM exports in `packages/*`.
- **Rationale:** Single lockfile, dependency-aware parallel builds (`3/3` apps in ~7s), zero stale package build artifacts during local development.

### ADR-04: Workers-Safe PBKDF2 (`100,000` Cap) + Optional Pepper

- **Decision:** Cap PBKDF2-SHA256 at `100,000` iterations using versioned self-describing hashes (`algo$iterations$salt$hash`) and support optional HMAC-SHA256 `PASSWORD_PEPPER`.
- **Rationale:** Cloudflare Workers (`workerd`) throws `NotSupportedError` for PBKDF2 iterations `> 100,000`, whereas Node.js allows `600,000`. The versioned format prevents production crashes while preserving defense-in-depth and seamless hash upgrades.

### ADR-05: Strict `sanitize-html` Defense-in-Depth for Private Vault

- **Decision:** Sanitize compiled Obsidian HTML with `@bytesbit/markdown` (`sanitize-html`) at **build time**, **sync write**, and **note read**.
- **Rationale:** Eliminates Stored XSS via `v-html` even if a note contains raw malicious HTML/SVG/event handlers or if a stale object existed in R2.

### ADR-06: Atomic Snapshot Sync for Deletion Awareness

- **Decision:** Replace direct upserts with `start → chunk → publish` snapshots backed by `vault_snapshots` and `vault_state.active_snapshot_id`.
- **Rationale:** Guarantees deleted/renamed notes disappear cleanly, empty vaults sync safely, and interrupted uploads never corrupt or wipe the currently published vault.

### ADR-07: Isolate Future CTF Platform & Dynamic Workloads

- **Decision:** Do not merge CTF gameplay tables or dynamic challenge containers into `apps/api` or `apps/web`.
- **Rationale:** Untrusted challenge code and high-write submission workloads belong in separate `apps/ctf-api` (separate D1) and `apps/challenge-runner` (isolated container/VM host).

### ADR-08: Defer Production Deployment Secrets (P0.1) & Omit Unneeded Config-Mgmt Tools

- **Decision:** Keep `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` unconfigured and defer `.github/workflows/deploy.yml` until launch (keeping `.github/workflows/ci.yml` active), include minimal Terraform IaC, and omit Pulumi/Ansible/Chef/Puppet.
- **Rationale:** Serverless Cloudflare Workers/Pages/D1/R2/KV require no OS/VM configuration management; Ansible becomes relevant only if a self-hosted VPS is introduced later for Attack-Defense or `challenge-runner`.
