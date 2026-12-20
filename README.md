# Bit Bytes (`bytesbit.tech`)

Official website for the **Bit Bytes** CTF team (Bangladesh · [CTFtime #457983](https://ctftime.org/team/457983)), built with **Nuxt 4**, **Hono.js**, **Tailwind CSS**, and **Cloudflare Pages**.

All Bangla CTF guides and roadmaps are automatically synced from [`team-bytesbit/ctf-roadmap`](https://github.com/team-bytesbit/ctf-roadmap) (`D:\Note\CTF-Guide` locally), preserving Obsidian `[[WikiLinks]]` and callouts.

## Directory Structure (Nuxt 4.x)

```text
app/               # Frontend (app.vue, app.config.ts, error.vue, assets, components, layouts, pages)
server/            # Hono.js backend API bridged via Nitro (server/app.ts + server/api/[...].ts)
shared/            # Shared data, generated vault JSON, and TypeScript types
public/            # Static root assets (favicon.svg, _headers)
scripts/           # Obsidian vault sync script (sync-content.mjs)
infra/terraform/   # Optional Cloudflare Pages + DNS IaC
.github/workflows/ # CI & Cloudflare Pages auto-deploy
```

## Hono.js API Endpoints (`/api/*`)

All `/api/*` requests are routed through **Hono.js** (`server/app.ts`) via `server/api/[...].ts` and work in both local dev and Cloudflare Pages Functions:

- `GET /api/health` — API health check & request ID
- `GET /api/team` — Team profile from `shared/data/team.json`
- `GET /api/guide/stats` — Synced CTF-Guide statistics
- `GET /api/ctftime/team` — CORS-safe proxy to CTFtime API v1 (`#457983`)

To add future backend features, create a Hono router under `server/` and mount it with `apiApp.route('/your-feature', router)` in `server/app.ts`.

## Quick Start

```bash
npm install
npm run dev
```

By default, `npm run sync` reads from `D:\Note\CTF-Guide` (if present) or `.content-sync/ctf-roadmap`. Override with:

```bash
CTF_GUIDE_DIR=/path/to/ctf-roadmap npm run sync
```

## Scripts

| Command                | Description                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run sync`         | Compiles Obsidian Markdown (`[[WikiLinks]]`, callouts, TOC, search index) into `data/generated/` |
| `npm run dev`          | Syncs content and starts Nuxt dev server on `http://localhost:3000`                              |
| `npm run generate`     | Syncs content and builds static output to `dist` for Cloudflare Pages                            |
| `npm run lint`         | Runs ESLint across Vue/TS/JS files                                                               |
| `npm run format:check` | Checks code formatting with Prettier                                                             |
| `npm run format`       | Auto-formats files with Prettier                                                                 |

## Docker (Optional Dev Environment)

```bash
docker compose up --build
```

Pass `CTF_GUIDE_PATH=/path/to/ctf-roadmap` if your vault lives somewhere other than `D:/Note/CTF-Guide`.

## CI/CD (GitHub Actions)

- **`.github/workflows/ci.yml`** — Runs ESLint, Prettier check, content sync, and static generation on every push/PR.
- **`.github/workflows/deploy.yml`** — Pulls the latest `team-bytesbit/ctf-roadmap`, builds `.output/public`, and deploys to Cloudflare Pages. Also accepts `repository_dispatch` (`content-updated`) so pushes to `ctf-roadmap` automatically rebuild `bytesbit.tech`.

Required GitHub Secrets for auto-deploy:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

## Infrastructure as Code (`infra/terraform/`)

A minimal **Terraform** configuration is included in `infra/terraform/` to manage the Cloudflare Pages project, custom domain, and DNS records for `bytesbit.tech`.

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars
# Fill in your Cloudflare IDs & token (never commit terraform.tfvars!)
terraform init
terraform plan
```

### Why Pulumi, Ansible, Chef, and Puppet Are Not Included

- **Pulumi:** Redundant alongside Terraform for a simple static Cloudflare Pages + DNS setup.
- **Ansible / Chef / Puppet:** Configuration management tools are designed for **self-hosted VMs/servers** (OS packages, firewalls, services). Because `bytesbit.tech` runs on **serverless Cloudflare Pages**, there are no servers to configure. (Consider adding Ansible only later if the team provisions a dedicated VPS for Attack-Defense CTFs or reverse-shell relays.)
