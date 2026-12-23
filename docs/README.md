# Bit Bytes (`bytesbit.tech`) — Documentation Index

Complete technical documentation for the **Bit Bytes** CTF team monorepo (Bangladesh · [CTFtime #457983](https://ctftime.org/team/457983)).

## Contents

| Document                                                           | Scope                                                                                                                           |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| [Architecture & System Design](architecture/system-design.md)      | Monorepo layout, Turborepo graph, data flows, Mermaid diagrams, D1/R2/KV ownership, brand system                                |
| [Features & API Reference](features/features-and-api.md)           | Every page across `web` & `admin`, complete `@bytesbit/api` endpoint table, shared packages                                     |
| [API & Code Reference](api/api-and-code-reference.md)              | Full JSON request/response contracts, error codes, Zod bounds, code snippets, and `curl` examples                               |
| [CTF Platform Structure](features/ctf-platform.md)                 | Isolated `apps/ctf-api` & `apps/ctf-web` Jeopardy skeleton, separate D1 schema, security invariants                             |
| [Security Model & Hardening](security/security-model.md)           | Stored XSS defense, snapshot sync, PBKDF2 Workers cap + pepper, session revocation, CSRF, rate limits, audit log                |
| [Cloudflare Deployment Guide](deployment/cloudflare-deployment.md) | Step-by-step D1/R2/KV provisioning, migrations, secrets, user provisioning, vault push, CI/CD, DNS, Terraform                   |
| [Local Development Guide](development/local-development.md)        | Prerequisites, running all apps locally, Turborepo commands, Obsidian vault sync, testing & linting                             |
| [Code Documentation](development/code-documentation.md)            | Code-level walkthrough of every shared package, Hono route, Nuxt composable, middleware, and script                             |
| [Architecture Decisions (ADR Summary)](decisions/adr-summary.md)   | Key technical trade-offs (Nuxt 4 vs Astro, Workers PBKDF2 100k cap, Hono extraction, monorepo boundaries, future CTF isolation) |

## Quick Links

- Root Overview: [../README.md](../README.md)
- Brand Guidelines: [../BRAND.md](../BRAND.md)
- Original Planning Briefs: `docs/ai_instruction/`
